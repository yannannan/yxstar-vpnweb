import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url), local = name => new URL('../' + name, import.meta.url);
function load(name, mocks = {}, env = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(local(name), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { exports, Buffer, URL, Request, Response, AbortSignal, console, process: { env }, ...globals, require: name => name in mocks ? mocks[name] : require(name) });
  return exports;
}
function fixture(extraEnv = {}, failSms = false, randomCodes) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,phone TEXT UNIQUE,email TEXT,status TEXT,permission_type TEXT,permission_type_name TEXT,created_at TEXT);
    INSERT INTO users VALUES(1,'13800000000','original@example.com','active','10001','普通用户','old'),(2,'13900000000','admin@example.com','active','10002','超级管理员','old');
    CREATE TABLE vpn_user_profiles(user_id INTEGER PRIMARY KEY,referral_code TEXT UNIQUE,referred_by INTEGER,trial_claimed INTEGER DEFAULT 0);
    CREATE TABLE vpn_sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER,expires_at TEXT);
    CREATE TABLE vpn_login_codes(phone TEXT PRIMARY KEY,code_hash TEXT,browser_hash TEXT,send_id TEXT,expires_at TEXT,sent_at TEXT,attempts INTEGER,ready INTEGER);
    CREATE TABLE vpn_auth_limits(bucket_hash TEXT PRIMARY KEY,window_start TEXT,hits INTEGER);
    CREATE TABLE points_wallets(user_id INTEGER PRIMARY KEY,balance INTEGER);INSERT INTO points_wallets VALUES(1,11730);
    CREATE TABLE points_ledger(id INTEGER PRIMARY KEY);
    CREATE TABLE vpn_client_downloads(id INTEGER PRIMARY KEY,platform TEXT,client TEXT,label TEXT,architecture TEXT,version TEXT,url TEXT,kind TEXT,enabled INTEGER,sort_order INTEGER,UNIQUE(platform,client,architecture));
    CREATE TABLE vpn_audit(actor_id INTEGER,action TEXT,target_type TEXT NOT NULL,target_id TEXT NOT NULL,description TEXT);`);
  const normalized = s => s.replace(/ FOR UPDATE/g, '').replace(/INSERT IGNORE/g, 'INSERT OR IGNORE').replace(/UTC_TIMESTAMP\(3\)/g, "strftime('%Y-%m-%d %H:%M:%f','now')");
  const query = (s, a = []) => sql.prepare(normalized(s)).all(...a), execute = async (s, a = []) => sql.prepare(normalized(s)).run(...a);
  let queue = Promise.resolve();
  // A pooled autocommit write must wait for a transaction, not run inside its SQLite connection.
  const exclusive = async work => { const previous = queue; let release; queue = new Promise(r => release = r); await previous; try { return await work(); } finally { release(); } };
  const db = { rows: async (s, a, conn) => conn ? query(s, a) : exclusive(() => query(s, a)), execute: async (s, a, conn) => conn ? execute(s, a) : exclusive(() => execute(s, a)), utc: d => d.toISOString().slice(0, 23).replace('T', ' '), sqlDate: s => s ? new Date(s.replace(' ', 'T') + 'Z') : null,
    plusDays: (d, n) => new Date(d.getTime() + n * 86400000), transaction: work => exclusive(async () => { sql.exec('BEGIN'); try { const result = await work({}); sql.exec('COMMIT'); return result; } catch (e) { sql.exec('ROLLBACK'); throw e; } }) };
  const http = load('lib/http.ts'), auth = load('lib/shared-auth.ts', { './db': db, './http': http });
  const sent = [], transports = [], env = { VPN_AUTH_CODE_SECRET: 'independent-vpn-test-secret-'.repeat(2), VPN_SMS_API_URL: 'https://sms.example.com/send', ...extraEnv };
  const sms = load('lib/sms-gateway.ts', { './http': http }, env, { fetch: async (url, options) => { sent.push(JSON.parse(options.body)); transports.push({url:String(url),options}); if (typeof failSms === 'function') return failSms(); if (failSms) throw Error('offline'); return Response.json({ code: 0 }); } });
  const service = load('lib/phone-auth.ts', { './db': db, './http': http, './shared-auth': auth, './sms-gateway': sms, ...(randomCodes ? {'node:crypto':{...require('node:crypto'),randomInt:(min,max)=>{assert.equal(min,100000);assert.equal(max,1000000);return randomCodes.shift();}}} : {}) }, env);
  const authResponse = load('lib/auth-response.ts', {'./http':http});
  const otp = () => sent.at(-1)?.message.match(/\d{6}/)[0];
  const establish = async (id, conn) => auth.issueSession(id, new (require('next/server').NextResponse)(), conn);
  const tutorials = load('lib/tutorials.ts'), downloads = load('lib/client-downloads.ts', { './http': http, './tutorials': tutorials });
  return { sql, db, http, auth, query, sent, transports, service, sms, authResponse, env, otp, establish, downloads };
}
const phone = '13800000000', newPhone = '13700000000';
const originRequest = (url, body, origin = 'https://vpn.example.com') => new Request('https://vpn.example.com' + url, { method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('本站短信独立存储摘要，登录沿用原用户ID与邮箱且不写商城积分', async () => {
  const f = fixture(), browser = (await f.service.sendLoginCode(phone)).browser, code = f.otp();
  assert.equal(browser.length, 43); const record = f.query('SELECT * FROM vpn_login_codes')[0];
  assert.equal(record.ready, 1); assert.notEqual(record.code_hash, code); assert.equal(record.code_hash.length, 64);
  const result = await f.service.verifyLogin({ phone, code, email: 'overwrite@example.com', permission_type: '10002' }, browser, f.establish);
  assert.equal(result.id, 1); assert.equal(f.query('SELECT email FROM users WHERE id=1')[0].email, 'original@example.com');
  assert.equal(f.query('SELECT permission_type FROM users WHERE id=1')[0].permission_type, '10001');
  assert.equal(f.query('SELECT balance FROM points_wallets')[0].balance, 11730); assert.equal(f.query('SELECT * FROM points_ledger').length, 0);
  assert.equal(f.query('SELECT * FROM vpn_login_codes').length, 0); assert.equal(f.query('SELECT * FROM vpn_sessions').length, 1);
  await assert.rejects(f.service.verifyLogin({ phone, code }, browser, f.establish), e => e.status === 400);
});

test('首次注册需有效邮箱，创建兼容普通用户且不能升级权限；会话写入失败整体回滚', async () => {
  const f = fixture(), browser = (await f.service.sendLoginCode(newPhone)).browser, code = f.otp();
  await assert.rejects(f.service.verifyLogin({ phone: newPhone, code }, browser, f.establish), e => e.status === 422);
  assert.equal(f.query('SELECT * FROM users').length, 2);
  await assert.rejects(f.service.verifyLogin({ phone: newPhone, code, email: 'new@example.com' }, browser, async () => { throw Error('session failed'); }), /session failed/);
  assert.equal(f.query('SELECT * FROM users').length, 2); assert.equal(f.query('SELECT * FROM vpn_login_codes').length, 1);
  const result = await f.service.verifyLogin({ phone: newPhone, code, email: 'new@example.com', permission_type: '10002' }, browser, f.establish);
  assert.ok(result.id > 2); assert.equal(f.query('SELECT permission_type FROM users WHERE id=?', [result.id])[0].permission_type, '10001');
  assert.equal(f.query('SELECT * FROM points_wallets').length, 1);
});

test('验证码绑定浏览器、5次错误锁定、过期及停用用户均不能获得会话', async () => {
  const f = fixture(), browser = (await f.service.sendLoginCode(phone)).browser, code = f.otp();
  await assert.rejects(f.service.verifyLogin({ phone, code }, 'x'.repeat(43), f.establish), e => e.status === 400);
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) await assert.rejects(f.service.verifyLogin({ phone, code: wrong }, browser, f.establish), e => e.status === 400);
  assert.equal(f.query('SELECT attempts FROM vpn_login_codes')[0].attempts, 5);
  await assert.rejects(f.service.verifyLogin({ phone, code }, browser, f.establish), e => e.status === 400);
  f.sql.exec("UPDATE vpn_login_codes SET attempts=0,expires_at='2000-01-01 00:00:00.000'");
  await assert.rejects(f.service.verifyLogin({ phone, code }, browser, f.establish), e => e.status === 400);
  f.sql.exec("UPDATE vpn_login_codes SET expires_at='2099-01-01 00:00:00.000';UPDATE users SET status='disabled' WHERE id=1");
  await assert.rejects(f.service.verifyLogin({ phone, code }, browser, f.establish), e => e.status === 403);
  assert.equal(f.query('SELECT * FROM vpn_sessions').length, 0);
});

test('并发短信请求受60秒锁保护，并发消费同一验证码只有一次成功', async () => {
  const f = fixture(), result = await Promise.allSettled([f.service.sendLoginCode(phone), f.service.sendLoginCode(phone)]);
  assert.equal(result.filter(r => r.status === 'fulfilled').length, 1); assert.equal(f.sent.length, 1);
  const browser = result.find(r => r.status === 'fulfilled').value.browser, code = f.otp();
  const verify = await Promise.allSettled([f.service.verifyLogin({ phone, code }, browser, f.establish), f.service.verifyLogin({ phone, code }, browser, f.establish)]);
  assert.equal(verify.filter(r => r.status === 'fulfilled').length, 1); assert.equal(f.query('SELECT * FROM vpn_sessions').length, 1);
});

test('手机号每小时限额持久化；未启用本地回退时短信故障不返回验证码，未配置密钥不发短信', async () => {
  const f = fixture(); let browser = '';
  for (let i = 0; i < 5; i++) { browser = (await f.service.sendLoginCode(phone, browser)).browser; f.sql.exec("UPDATE vpn_login_codes SET sent_at='2000-01-01 00:00:00.000'"); }
  await assert.rejects(f.service.sendLoginCode(phone, browser), e => e.status === 429); assert.equal(f.sent.length, 5);
  for (const NODE_ENV of ['development', 'production']) { const failed = fixture({ NODE_ENV }, true); await assert.rejects(failed.service.sendLoginCode(phone), e => e.status === 503); assert.equal(failed.query('SELECT ready FROM vpn_login_codes')[0].ready, 0); assert.equal(failed.query('SELECT code_hash FROM vpn_login_codes')[0].code_hash, ''); }
  const missing = fixture({ VPN_AUTH_CODE_SECRET: '' }); await assert.rejects(missing.service.sendLoginCode(phone), e => e.status === 503); assert.equal(missing.sent.length, 0);
});

test('本站认证接口拒绝跨站请求；短信成功后返回注册状态，不泄露验证码', async () => {
  const f = fixture(), route = load('app/api/auth/send-code/route.ts', { '@/lib/http': f.http, '@/lib/auth-response': f.authResponse, '@/lib/sms-gateway': f.sms, '@/lib/phone-auth': f.service, '@/lib/db': f.db });
  assert.equal((await route.POST(originRequest('/api/auth/send-code', { phone }, 'https://evil.example'))).status, 403); assert.equal(f.sent.length, 0);
  const response = await route.POST(originRequest('/api/auth/send-code', { phone })); assert.equal(response.status, 200);
  const body = await response.json(); assert.equal(body.code, undefined); assert.equal(body.demoCode, undefined); assert.equal(body.registered, true);
  const fresh = await route.POST(originRequest('/api/auth/send-code', { phone: newPhone }));
  assert.equal(fresh.status, 200); const freshBody = await fresh.json();
  assert.equal(freshBody.registered, false); assert.equal(freshBody.code, undefined); assert.equal(f.query('SELECT * FROM users').length, 2);
  const failed = fixture({}, true), failedRoute = load('app/api/auth/send-code/route.ts', { '@/lib/http': failed.http, '@/lib/auth-response': failed.authResponse, '@/lib/sms-gateway': failed.sms, '@/lib/phone-auth': failed.service, '@/lib/db': failed.db });
  const failure = await failedRoute.POST(originRequest('/api/auth/send-code', { phone })); assert.equal(failure.status, 503); assert.equal((await failure.json()).registered, undefined);
  assert.match(response.headers.get('set-cookie'), /vpn_login_browser=.*HttpOnly.*SameSite=lax/i);
});

test('登录后会话可鉴权及退出；旧SSO链接只返回VPN登录，不访问商城', async () => {
  const f = fixture(), browser = (await f.service.sendLoginCode(phone)).browser, code = f.otp();
  const route = load('app/api/auth/verify/route.ts', { '@/lib/http': f.http, '@/lib/auth-response': f.authResponse, '@/lib/sms-gateway': f.sms, '@/lib/phone-auth': f.service, '@/lib/auth': f.auth });
  const request = originRequest('/api/auth/verify', { phone, code }); request.headers.set('cookie', 'vpn_login_browser=' + browser);
  const response = await route.POST(request); assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';')[0], authenticated = new Request('https://vpn.example.com/api/dashboard', { headers: { cookie } });
  assert.equal((await f.auth.sessionUser(authenticated)).id, 1);
  await f.auth.dropSession(new (require('next/server').NextResponse)(), authenticated); assert.equal(await f.auth.sessionUser(authenticated), null);
  const legacy = load('app/api/auth/sso/start/route.ts', {}, {}, { fetch: () => { throw Error('must stay local'); } });
  assert.equal(legacy.GET(new Request('https://vpn.example.com/api/auth/sso/start')).headers.get('location'), 'https://vpn.example.com/login');
});

test('短信网关兼容商城配置、签名、请求格式及成功响应，真实发送不返回本地码', async () => {
  const f = fixture({ VPN_SMS_API_URL: '', SMS_API_URL: 'https://shared-sms.example.com/send', VPN_SMS_API_TOKEN: 'test-token' });
  const delivery = await f.service.sendLoginCode(phone, '', true);
  assert.equal(delivery.fallback, false); assert.equal(delivery.demoCode, undefined);
  assert.equal(f.transports[0].url, 'https://shared-sms.example.com/send');
  assert.equal(f.sent[0].mobile, phone); assert.equal(f.sent[0].dstime, '');
  assert.match(f.sent[0].message, /^【宇星脉通】您的验证码为：\d{6}，宇星脉通$/);
  assert.equal(f.transports[0].options.headers.Authorization, 'Bearer test-token');
  const preferred = fixture({ VPN_SMS_API_URL: 'https://vpn-sms.example.com/send', SMS_API_URL: 'https://shared-sms.example.com/send' });
  assert.equal(preferred.sms.smsGatewayConfig().endpoint.href, 'https://vpn-sms.example.com/send');
  const defaults = fixture({ VPN_SMS_API_URL: '', SMS_API_URL: '' });
  assert.equal(defaults.sms.smsGatewayConfig().endpoint.href, 'http://127.0.0.1:9268/api/sms/send');
});

test('开发回退使用新随机6位码，绑定浏览器、一次性消费，生产环境拒绝已产生的本地码', async () => {
  const f = fixture({ NODE_ENV: 'development', VPN_SMS_DEMO_ENABLED: 'true' }, true, [123456, 654321]);
  const delivery = await f.service.sendLoginCode(phone, '', true);
  assert.equal(f.otp(), '123456'); assert.equal(delivery.fallback, true); assert.equal(delivery.demoCode, '654321');
  assert.notEqual(f.query('SELECT code_hash FROM vpn_login_codes')[0].code_hash, f.service.codeHash(phone, delivery.demoCode));
  assert.equal(f.query('SELECT code_hash FROM vpn_login_codes')[0].code_hash, f.service.codeHash(phone, delivery.demoCode, 'local'));
  await assert.rejects(f.service.verifyLogin({ phone, code: delivery.demoCode }, 'x'.repeat(43), f.establish, true), e => e.status === 400);
  f.env.NODE_ENV = 'production';
  await assert.rejects(f.service.verifyLogin({ phone, code: delivery.demoCode }, delivery.browser, f.establish, true), e => e.status === 400);
  assert.equal(f.query('SELECT * FROM vpn_sessions').length, 0);
  f.env.NODE_ENV = 'development';
  assert.equal((await f.service.verifyLogin({ phone, code: delivery.demoCode }, delivery.browser, f.establish, true)).id, 1);
  await assert.rejects(f.service.verifyLogin({ phone, code: delivery.demoCode }, delivery.browser, f.establish, true), e => e.status === 400);
});

test('断网、HTTP错误、网关业务错误和非JSON响应均按本地开发开关回退；限流和落库错误不回退', async () => {
  const env = { NODE_ENV: 'development', VPN_SMS_DEMO_ENABLED: 'true' };
  for (const failure of [true, () => Response.json({ code: 0 }, { status: 503 }), () => Response.json({ code: 9 }), () => new Response('invalid')]) {
    const f = fixture(env, failure, [234567, 765432]);
    const delivery = await f.service.sendLoginCode(phone, '', true);
    assert.equal(delivery.demoCode, '765432'); assert.equal(f.query('SELECT ready FROM vpn_login_codes')[0].ready, 1);
  }
  const limited = fixture(env, true); await limited.service.sendLoginCode(phone, '', true);
  await assert.rejects(limited.service.sendLoginCode(phone, '', true), e => e.status === 429); assert.equal(limited.sent.length, 1);
  const broken = fixture(env, true);
  broken.sql.exec("CREATE TRIGGER fail_code_ready BEFORE UPDATE ON vpn_login_codes WHEN NEW.ready=1 BEGIN SELECT RAISE(ABORT,'write failed');END");
  await assert.rejects(broken.service.sendLoginCode(phone, '', true), /write failed/);
});

test('回退只可用于显式启用的本机开发请求，生产、测试和外网域名不得返回本地码', async () => {
  for (const NODE_ENV of ['production', 'test', undefined]) {
    const f = fixture({ NODE_ENV, VPN_SMS_DEMO_ENABLED: 'true' }, true);
    await assert.rejects(f.service.sendLoginCode(phone, '', true), e => e.status === 503);
    assert.equal(f.sms.localSmsDemoAllowed(new Request('http://localhost:3300')), false);
  }
  const f = fixture({ NODE_ENV: 'development', VPN_SMS_DEMO_ENABLED: 'true', APP_ORIGIN: 'http://localhost:3300' }, true);
  assert.equal(f.sms.localSmsDemoAllowed(new Request('http://localhost:3300')), true);
  assert.equal(f.sms.localSmsDemoAllowed(new Request('https://vpn.example.com')), false);
  const route = load('app/api/auth/send-code/route.ts', { '@/lib/http': f.http, '@/lib/auth-response': f.authResponse, '@/lib/sms-gateway': f.sms, '@/lib/phone-auth': f.service, '@/lib/db': f.db }, f.env);
  const request = new Request('http://localhost:3300/api/auth/send-code', { method: 'POST', headers: { origin: 'http://localhost:3300', 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
  const response = await route.POST(request), body = await response.json();
  assert.equal(response.status, 200); assert.equal(body.registered, true); assert.equal(body.fallback, true); assert.match(body.demoCode, /^\d{6}$/);
  assert.match(body.message, /未发送短信/); assert.match(response.headers.get('cache-control'), /no-store/);
});

const draft = { platform: 'windows', client: 'clash', label: '下载 Windows x64', architecture: 'x64', version: '2.6.0', url: 'https://downloads.example.com/client.exe', kind: 'installer', enabled: true, sortOrder: 0 };
const zipDraft = { ...draft, client: 'anyconnect', version: '4.1.06013', url: 'https://downloads.example.com/anyconnect-win-4.1.06013-pre-deploy-k9.zip?download=1' };
const redirectDraft = { ...zipDraft, url: 'https://downloads.example.com/get?client=windows&key=one%2Ftwo#download' };
test('下载地址接受无后缀的 HTTP/HTTPS 链接，拒绝脚本链接和含账号密码的地址', () => {
  const { downloads: d } = fixture(); assert.equal(d.downloadDraft(draft).url, draft.url);
  assert.equal(d.downloadDraft(zipDraft).url, zipDraft.url);
  assert.equal(d.downloadDraft(redirectDraft).url, redirectDraft.url);
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'file:///a.exe', 'https://u:p@x/a.exe', '/download', 'invalid']) assert.throws(() => d.downloadDraft({ ...draft, url }));
  assert.throws(() => d.downloadDraft({ ...draft, platform: 'ios', client: 'clash' }));
  assert.equal(d.downloadDraft({ ...redirectDraft, platform: 'ios', client: 'karing', kind: 'store' }).url, redirectDraft.url);
  assert.equal(d.downloadDraft({ ...draft, platform: 'ios', client: 'karing', kind: 'store', url: 'https://apps.apple.com/us/app/karing/id6472431552' }).kind, 'store');
});

test('VPN管理员可配置各教程下载；公开接口只返回已启用且匹配的安装包', async () => {
  const f = fixture(), admin = { requireAdmin: async () => ({ id: 2 }) }, mocks = { '@/lib/http': f.http, '@/lib/db': f.db, '@/lib/auth': admin, '@/lib/client-downloads': f.downloads };
  const route = load('app/api/admin/downloads/route.ts', mocks), post = b => route.POST(originRequest('/api/admin/downloads', b));
  assert.equal((await post(draft)).status, 200); assert.equal((await post(draft)).status, 409);
  const [item] = f.query('SELECT * FROM vpn_client_downloads'); assert.equal(f.query('SELECT * FROM vpn_audit').length, 1);
  const publicRoute = load('app/api/downloads/route.ts', mocks), get = () => publicRoute.GET(new Request('https://vpn.example.com/api/downloads?platform=windows&client=clash'));
  assert.equal((await (await get()).json()).downloads[0].url, draft.url);
  assert.equal((await post({ ...draft, id: item.id, enabled: false })).status, 200); assert.equal((await (await get()).json()).downloads.length, 0);
  assert.equal((await post(redirectDraft)).status, 200);
  f.sql.exec("INSERT INTO vpn_client_downloads(platform,client,label,architecture,version,url,kind,enabled,sort_order) VALUES('windows','anyconnect','旧无效地址','arm64','','javascript:alert(1)','installer',1,1)");
  const windowsLinks = await publicRoute.GET(new Request('https://vpn.example.com/api/downloads?platform=windows&client=anyconnect'));
  assert.deepEqual((await windowsLinks.json()).downloads.map(item => item.url), [redirectDraft.url]);
  f.sql.exec("UPDATE users SET permission_type='10001' WHERE id=2"); assert.equal((await post({ ...draft, id: item.id })).status, 403);
  assert.equal((await route.POST(originRequest('/api/admin/downloads', draft, 'https://evil.example'))).status, 403);
});

test('下载配置与审计同事务，审计失败回滚；官方包SQL重跑不覆盖后台修改', async () => {
  const f = fixture(); f.sql.exec("CREATE TRIGGER fail_audit BEFORE INSERT ON vpn_audit BEGIN SELECT RAISE(ABORT,'audit failed');END");
  const route = load('app/api/admin/downloads/route.ts', { '@/lib/http': f.http, '@/lib/db': f.db, '@/lib/auth': { requireAdmin: async () => ({ id: 2 }) }, '@/lib/client-downloads': f.downloads });
  assert.equal((await route.POST(originRequest('/api/admin/downloads', draft))).status, 500); assert.equal(f.query('SELECT * FROM vpn_client_downloads').length, 0);
  const seed = readFileSync(local('sql/009_official_client_downloads.sql'), 'utf8').replace(/--[^\n]*/g, '').replace('SET NAMES utf8mb4;', '').replace('INSERT IGNORE', 'INSERT OR IGNORE');
  f.sql.exec(seed); assert.equal(f.query('SELECT * FROM vpn_client_downloads').length, 16);
  for (const row of f.query('SELECT * FROM vpn_client_downloads')) assert.equal(f.downloads.validateDownloadUrl(row.url), row.url);
  f.sql.exec("UPDATE vpn_client_downloads SET url='https://my.example/client.exe',enabled=0 WHERE id=1"); f.sql.exec(seed);
  assert.equal(f.query('SELECT * FROM vpn_client_downloads').length, 16); assert.equal(f.query('SELECT url FROM vpn_client_downloads WHERE id=1')[0].url, 'https://my.example/client.exe');
});
