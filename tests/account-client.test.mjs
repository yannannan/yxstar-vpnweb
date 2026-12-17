import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function fixture(fetch) {
  let state;
  const effects = [],
    window = new EventTarget(),
    document = new EventTarget();
  document.visibilityState = 'visible';
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync(new URL('../lib/account-client.ts', import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      fetch,
      window,
      document,
      Event,
      localStorage: { setItem() {} },
      require: () => ({
        useSyncExternalStore: (_subscribe, get) => {
          state = get();
          return state;
        },
        useEffect: (effect) => effects.push(effect),
      }),
    },
  );
  const snapshot = () => {
    exports.useAccount();
    return state;
  };
  return { ...exports, snapshot, effects };
}
const account = {
  authenticated: true,
  user: { id: 1, nickname: '共享昵称', role: 'user' },
  pointsBalance: 11730,
};
test('并发读取共用一次请求；读取异常保留登录身份但不展示旧积分', async () => {
  let resolve,
    calls = 0;
  const f = fixture(() => {
    calls++;
    return new Promise((r) => {
      resolve = r;
    });
  });
  const first = f.refreshAccount(false),
    second = f.refreshAccount(false);
  assert.equal(calls, 1);
  resolve(Response.json(account));
  await Promise.all([first, second]);
  assert.equal(f.snapshot().account.pointsBalance, 11730);
  const refresh = f.refreshAccount();
  resolve(Response.json({ error: '读取失败' }, { status: 503 }));
  await refresh;
  assert.equal(f.snapshot().account.authenticated, true);
  assert.equal(f.snapshot().account.pointsBalance, null);
  assert.equal(f.snapshot().error, '读取失败');
});

test('退出登录后，退出前发出的账户请求不能恢复旧身份', async () => {
  let resolve;
  const f = fixture((url) =>
    url === '/api/auth/logout'
      ? Promise.resolve(Response.json({ ok: true }))
      : new Promise((r) => {
          resolve = r;
        }),
  );
  const pending = f.refreshAccount();
  await f.signOutAccount();
  assert.equal(f.snapshot().account.authenticated, false);
  resolve(Response.json(account));
  await pending;
  assert.equal(f.snapshot().account.user, null);
});
