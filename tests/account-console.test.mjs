import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url);
function load(file, mocks = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(new URL('../' + file, import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      Buffer,
      URL,
      Request,
      Response,
      console,
      process: { env: {} },
      ...globals,
      require: (name) => (name in mocks ? mocks[name] : require(name)),
    },
  );
  return exports;
}
function fixture() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,phone TEXT,email TEXT,status TEXT,permission_type TEXT,permission_type_name TEXT,created_at TEXT);
    INSERT INTO users VALUES(1,'13800000000','user@example.test','active','10001','普通用户','2026-01-01'),(2,'13900000000','admin@example.test','active','10002','管理员','2026-01-01');
    CREATE TABLE yxshop_user_profiles(user_id INTEGER PRIMARY KEY,nickname TEXT,avatar_data TEXT,avatar_mime TEXT,avatar_version TEXT,created_at TEXT,updated_at TEXT);
    INSERT INTO yxshop_user_profiles VALUES(1,'共享昵称','','','shared-version','old','old');
    CREATE TABLE points_wallets(user_id INTEGER PRIMARY KEY,balance INTEGER); INSERT INTO points_wallets VALUES(1,11730);
    CREATE TABLE vpn_nodes(id INTEGER PRIMARY KEY,name TEXT,country TEXT,server TEXT,port INTEGER,protocol TEXT,sort_order INTEGER,enabled INTEGER,upstream_username TEXT,upstream_password TEXT);
    INSERT INTO vpn_nodes VALUES(1,'原节点','日本','node.example.test',1080,'socks5',0,1,'private-user','private-secret');
    CREATE TABLE vpn_audit(id INTEGER PRIMARY KEY,actor_id INTEGER,action TEXT,target_type TEXT,target_id TEXT,description TEXT,created_at TEXT);
    CREATE TABLE vpn_user_profiles(user_id INTEGER PRIMARY KEY,trial_claimed INTEGER,created_at TEXT); INSERT INTO vpn_user_profiles VALUES(1,0,'2026-01-01');
    CREATE TABLE vpn_plans(id INTEGER PRIMARY KEY,name TEXT,slug TEXT,price_cents INTEGER,duration_days INTEGER,traffic_bytes INTEGER,active INTEGER,is_trial INTEGER,sort_order INTEGER);
    INSERT INTO vpn_plans VALUES(1,'月度套餐','month',698,31,64424509440,1,0,1),(2,'试用','trial',0,7,1073741824,0,1,0);
    CREATE TABLE vpn_orders(id TEXT PRIMARY KEY,user_id INTEGER,plan_id INTEGER,amount_cents INTEGER,status TEXT,created_at TEXT,paid_at TEXT,receipt_reference TEXT);
    CREATE TABLE vpn_subscriptions(id INTEGER PRIMARY KEY,user_id INTEGER,plan_id INTEGER,status TEXT,base_bytes INTEGER,inherited_bytes INTEGER,used_bytes INTEGER,starts_at TEXT,expires_at TEXT);
    CREATE TABLE vpn_plan_payment_qrs(id INTEGER PRIMARY KEY,plan_id INTEGER,amount_cents INTEGER,enabled INTEGER,image_url TEXT);`);
  const clean = (s) =>
    s
      .replace(/ FOR UPDATE/g, '')
      .replace(/CONCAT\('用户',RIGHT\(u.phone,4\)\)/g, "('用户'||substr(u.phone,-4))")
      .replace(/UTC_TIMESTAMP\(3\)/g, "'2026-12-16 00:00:00.000'")
      .replace(/DATE_ADD\(paid_at,INTERVAL 8 HOUR\)/g, "datetime(paid_at,'+8 hours')")
      .replace(
        /ON DUPLICATE KEY UPDATE (.*)$/,
        (_, tail) => 'ON CONFLICT(user_id) DO UPDATE SET ' + tail.replace(/VALUES\((\w+)\)/g, 'excluded.$1'),
      );
  const query = (s, a = []) => sql.prepare(clean(s)).all(...a);
  const db = {
    rows: async (s, a) => query(s, a),
    execute: async (s, a = []) => {
      const r = sql.prepare(clean(s)).run(...a);
      return { insertId: Number(r.lastInsertRowid), affectedRows: Number(r.changes) };
    },
    utc: (d) => d.toISOString().slice(0, 23).replace('T', ' '),
    transaction: async (work) => {
      sql.exec('BEGIN');
      try {
        const r = await work({});
        sql.exec('COMMIT');
        return r;
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
  };
  const http = load('lib/http.ts'),
    types = load('lib/account-types.ts');
  let current = { id: 1, role: 'user' };
  const auth = {
    sessionUser: async () => current,
    requireUser: async () => {
      if (!current) throw new http.ApiError(401, '请登录');
      return current;
    },
    requireAdmin: async () => {
      if (current?.role !== 'admin') throw new http.ApiError(current ? 403 : 401, '需要管理员权限');
      return current;
    },
  };
  const points = load('lib/mall-points.ts', { './db': db, './http': http });
  const service = load('lib/account-service.ts', {
    './auth': auth,
    './db': db,
    './http': http,
    './mall-points': points,
    './account-types': types,
  });
  return {
    sql,
    db,
    query,
    http,
    auth,
    service,
    setUser: (user) => {
      current = user;
    },
  };
}
const request = (path, body) =>
  new Request(
    'https://vpn.example.test' + path,
    body
      ? {
          method: 'POST',
          headers: { origin: 'https://vpn.example.test', 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aST8AAAAASUVORK5CYII=',
  'base64',
);

test('登录资料读取商城昵称头像与积分，未登录不查询资料；积分失败不退出登录', async () => {
  const f = fixture(),
    a = await f.service.readAccount(request('/api/account'));
  assert.equal(a.user.nickname, '共享昵称');
  assert.equal(a.user.maskedPhone, '138****0000');
  assert.equal(a.user.role, 'user');
  assert.equal(a.pointsBalance, 11730);
  assert.equal(a.user.avatarUrl, '/api/account/avatar?v=shared-version');
  f.sql.exec('DROP TABLE points_wallets');
  const degraded = await f.service.readAccount(request('/api/account'));
  assert.equal(degraded.authenticated, true);
  assert.equal(degraded.pointsBalance, null);
  assert.match(degraded.pointsMessage, /重试/);
  f.setUser(null);
  f.sql.exec('DROP TABLE users');
  assert.equal((await f.service.readAccount(request('/api/account'))).authenticated, false);
});

test('资料保存只修改当前用户昵称头像邮箱，忽略用户ID、角色、手机号和积分；失败回滚', async () => {
  const f = fixture();
  await f.service.saveProfile(request('/api/account'), {
    nickname: '新昵称',
    email: 'new@example.test',
    avatar: { data: png.toString('base64'), mime: 'image/png' },
    id: 2,
    role: 'admin',
    phone: '13000000000',
    pointsBalance: 999999,
  });
  const u = f.query('SELECT * FROM users WHERE id=1')[0],
    p = f.query('SELECT * FROM yxshop_user_profiles WHERE user_id=1')[0];
  assert.equal(u.email, 'new@example.test');
  assert.equal(u.phone, '13800000000');
  assert.equal(u.permission_type, '10001');
  assert.equal(p.nickname, '新昵称');
  assert.equal(p.avatar_data, png.toString('base64'));
  assert.equal(p.avatar_version.length, 64);
  assert.equal(f.query('SELECT balance FROM points_wallets')[0].balance, 11730);
  assert.equal(f.query('SELECT email FROM users WHERE id=2')[0].email, 'admin@example.test');
  await f.service.saveProfile(request('/api/account'), { nickname: '保留头像', email: 'new@example.test' });
  assert.equal(
    f.query('SELECT avatar_version FROM yxshop_user_profiles')[0].avatar_version,
    p.avatar_version,
  );
  f.sql.exec("CREATE TRIGGER fail_email BEFORE UPDATE ON users BEGIN SELECT RAISE(ABORT,'save failed');END");
  await assert.rejects(
    f.service.saveProfile(request('/api/account'), {
      nickname: '不能保存',
      email: 'broken@example.test',
      removeAvatar: true,
    }),
    /save failed/,
  );
  assert.equal(f.query('SELECT nickname FROM yxshop_user_profiles')[0].nickname, '保留头像');
  f.sql.exec('DROP TRIGGER fail_email');
  await f.service.saveProfile(request('/api/account'), {
    nickname: '恢复默认',
    email: 'new@example.test',
    removeAvatar: true,
  });
  assert.equal(f.query('SELECT avatar_data FROM yxshop_user_profiles')[0].avatar_data, '');
});

test('资料接口拒绝跨站、无会话及无效图片；头像仅能读取本人且禁止缓存', async () => {
  const f = fixture(),
    mocks = {
      '@/lib/auth': f.auth,
      '@/lib/db': f.db,
      '@/lib/http': f.http,
      '@/lib/account-service': f.service,
    };
  const route = load('app/api/account/route.ts', mocks),
    avatar = load('app/api/account/avatar/route.ts', mocks);
  const cross = request('/api/account', { nickname: '新昵称', email: 'a@example.test' });
  cross.headers.set('origin', 'https://evil.example');
  assert.equal((await route.POST(cross)).status, 403);
  for (const image of [
    { data: Buffer.from('<svg/>').toString('base64'), mime: 'image/png' },
    { data: png.toString('base64'), mime: 'image/svg+xml' },
    { data: Buffer.alloc(1048577).toString('base64'), mime: 'image/png' },
  ])
    assert.throws(() => f.service.avatarImage(image));
  await f.service.saveProfile(request('/api/account'), {
    nickname: '昵称',
    email: 'a@example.test',
    avatar: { data: png.toString('base64'), mime: 'image/png' },
  });
  const response = await avatar.GET(request('/api/account/avatar?userId=2'));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
  f.setUser(null);
  assert.equal(
    (await route.POST(request('/api/account', { nickname: 'x', email: 'a@example.test' }))).status,
    401,
  );
  assert.equal((await avatar.GET(request('/api/account/avatar'))).status, 401);
});

test('后台查询分模块分页与筛选，只读取用户积分，不暴露节点密码', async () => {
  const f = fixture(),
    data = load('lib/admin-console.ts', { './db': f.db, './http': f.http });
  for (let i = 0; i < 25; i++)
    f.sql
      .prepare('INSERT INTO vpn_orders VALUES(?,?,?,?,?,?,?,?)')
      .run(
        'order-' + i,
        1,
        1,
        698,
        i < 22 ? 'pending' : 'paid',
        '2026-12-16 00:00:00',
        '2026-12-16 01:00:00',
        '',
      );
  const get = (query) => data.consoleData(new URL('https://vpn.example.test/api/admin/console?' + query));
  const page = await get('resource=orders&status=pending&page=2');
  assert.equal(page.total, 22);
  assert.equal(page.items.length, 2);
  assert.equal(page.page, 2);
  assert.equal((await get('resource=orders&q=%27%20OR%201%3D1--')).total, 0);
  assert.equal((await get('resource=orders&page=999')).page, 2);
  assert.equal((await get('resource=users')).items[0].points_balance, 11730);
  const nodes = await get('resource=nodes');
  assert.equal(nodes.items[0].server, 'node.example.test');
  assert.equal(nodes.items[0].upstream_password, undefined);
  assert.equal(nodes.items[0].upstream_username, undefined);
  const overview = await get('resource=overview');
  assert.equal(overview.summary.pending, 22);
  assert.equal(overview.summary.revenue, 2094);
  assert.equal(overview.recent.length, 5);
  assert.equal(overview.trial.plan.duration_days, 7);
  assert.equal((await get('resource=payments')).items[0].methods, 0);
  assert.equal((await get('resource=audit')).total, 0);
  await assert.rejects(get('resource=orders&status=unknown'), (e) => e.status === 400);
  await assert.rejects(get('resource=users&page=1.1'), (e) => e.status === 400);
  const route = load('app/api/admin/console/route.ts', {
    '@/lib/auth': f.auth,
    '@/lib/http': f.http,
    '@/lib/admin-console': {
      consoleData: () => {
        throw Error('must authenticate first');
      },
    },
  });
  assert.equal((await route.GET(request('/api/admin/console'))).status, 403);
});

test('节点编辑保留认证资料，创建默认停用、严格校验、重新核对权限且审计失败回滚', async () => {
  const f = fixture();
  f.setUser({ id: 2, role: 'admin' });
  const route = load('app/api/admin/nodes/route.ts', {
    '@/lib/auth': f.auth,
    '@/lib/http': f.http,
    '@/lib/db': f.db,
  });
  const post = (body) => route.POST(request('/api/admin/nodes', body)),
    draft = {
      action: 'save',
      name: '新节点',
      country: '新加坡',
      server: 'sg.example.test',
      port: 1080,
      protocol: 'socks5',
      sortOrder: 1,
    };
  assert.equal((await post({ ...draft, id: 1, upstream_password: 'overwrite' })).status, 200);
  assert.equal(
    f.query('SELECT upstream_password FROM vpn_nodes WHERE id=1')[0].upstream_password,
    'private-secret',
  );
  const created = await (await post(draft)).json();
  assert.equal(f.query('SELECT enabled FROM vpn_nodes WHERE id=?', [created.id])[0].enabled, 0);
  assert.equal((await post({ action: 'status', id: created.id, enabled: 'true' })).status, 400);
  assert.equal((await post({ ...draft, port: 65536 })).status, 400);
  assert.equal((await post({ action: 'status', id: created.id, enabled: true })).status, 200);
  f.sql.exec(
    "CREATE TRIGGER fail_audit BEFORE INSERT ON vpn_audit BEGIN SELECT RAISE(ABORT,'audit failed');END",
  );
  assert.equal((await post({ action: 'status', id: created.id, enabled: false })).status, 500);
  assert.equal(f.query('SELECT enabled FROM vpn_nodes WHERE id=?', [created.id])[0].enabled, 1);
  f.sql.exec("UPDATE users SET permission_type='10001' WHERE id=2");
  assert.equal((await post(draft)).status, 403);
});
