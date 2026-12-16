import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const elements = node => React.isValidElement(node) ? [node, ...React.Children.toArray(node.props.children).flatMap(elements)] : [];
const tick = () => new Promise(resolve => setImmediate(resolve));
function host({ registered = true, fallback = false, deferred = false, missingStatus = false, status = 200 } = {}) {
  const hooks = [], requests = [], pending = []; let cursor = 0, successes = 0;
  const react = { ...React,
    useState(initial) { const index = cursor++; hooks[index] ??= { value: typeof initial === 'function' ? initial() : initial }; return [hooks[index].value, value => { hooks[index].value = typeof value === 'function' ? value(hooks[index].value) : value; }]; },
    useRef(initial) { const index = cursor++; hooks[index] ??= { current: initial }; return hooks[index]; },
    useEffect(callback, deps) { const index = cursor++; if (!hooks[index] || JSON.stringify(hooks[index].deps) !== JSON.stringify(deps)) { hooks[index]?.cleanup?.(); hooks[index] = { deps, cleanup: callback() }; } },
  };
  const exports = {}, source = readFileSync(new URL('../components/phone-auth-form.tsx', import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports, AbortController, URLSearchParams, window: { location: { search: '' }, setTimeout: () => 1, clearTimeout() {} },
    require: name => name === 'react' ? react : name === 'next/link' ? { default: 'a' } : require(name),
    fetch: (url, options) => { requests.push({ url, options, body: JSON.parse(options.body) }); if (deferred) return new Promise(resolve => pending.push(resolve)); return Promise.resolve(Response.json({ ok: status === 200, ...(missingStatus ? {} : { registered }), ...(fallback ? { fallback: true, demoCode: '654321' } : {}), message: status === 200 ? '本地随机验证码' : '发送失败' }, { status })); },
  });
  function render() { cursor = 0; return exports.PhoneAuthForm({ onSuccess: () => { successes++; }, onDismiss() {} }); }
  const input = type => elements(render()).find(n => n.type === 'input' && n.props.type === type);
  const codeInput = () => elements(render()).find(n => n.type === 'input' && n.props.id === 'vpn-login-code');
  return { render, input, codeInput, requests, pending, get successes() { return successes; }, send: () => elements(render()).find(n => n.type === 'button' && n.props.type === 'button').props.onClick(),
    submit: () => elements(render()).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} }),
    unmount() { for (const hook of hooks) hook?.cleanup?.(); },
  };
}

test('本地随机码自动填入，真实短信保持空白；新用户才显示邮箱并提交', async () => {
  for (const registered of [true, false]) for (const fallback of [true, false]) {
    const f = host({ registered, fallback }); assert.equal(f.input('email'), undefined);
    f.input('tel').props.onChange({ target: { value: '13800000000' } }); f.send(); await tick();
    assert.equal(f.codeInput().props.value, fallback ? '654321' : ''); assert.equal(Boolean(f.input('email')), !registered);
    if (!fallback) f.codeInput().props.onChange({ target: { value: '123456' } });
    if (!registered) f.input('email').props.onChange({ target: { value: ' new@example.com ' } });
    f.submit(); await tick(); assert.equal(f.successes, 1);
    assert.equal('email' in f.requests.at(-1).body, !registered);
    if (!registered) assert.equal(f.requests.at(-1).body.email, 'new@example.com');
  }
});

test('重复点击只发一次请求；切换手机号或关闭弹窗取消请求，迟到响应不覆盖新状态', async () => {
  const f = host({ deferred: true }); f.input('tel').props.onChange({ target: { value: '13800000000' } });
  f.send(); f.send(); assert.equal(f.requests.length, 1);
  f.input('tel').props.onChange({ target: { value: '13900000000' } }); assert.equal(f.requests[0].options.signal.aborted, true);
  f.pending[0](Response.json({ ok: true, registered: false, fallback: true, demoCode: '654321' })); await tick();
  assert.equal(f.codeInput().props.value, ''); assert.equal(f.input('email'), undefined);
  f.send(); f.unmount(); assert.equal(f.requests[1].options.signal.aborted, true);
  f.pending[1](Response.json({ ok: true, registered: false, fallback: true, demoCode: '765432' })); await tick(); assert.equal(f.successes, 0);
});

test('缺少注册状态或发送失败时不显示邮箱、不自动填码，也不能提交验证', async () => {
  for (const options of [{ missingStatus: true }, { status: 503 }]) {
    const f = host({ ...options, fallback: true }); f.input('tel').props.onChange({ target: { value: '13800000000' } }); f.send(); await tick();
    assert.equal(f.input('email'), undefined); assert.equal(f.codeInput().props.value, '');
    f.submit(); await tick(); assert.equal(f.requests.length, 1); assert.equal(f.successes, 0);
  }
});
