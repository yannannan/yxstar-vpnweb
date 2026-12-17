import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyLoginTarget} from '../lib/login-entry.ts';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('旧登录注册入口跳转首页弹窗并保留合法邀请关系',()=>{
  assert.equal(legacyLoginTarget('ABCDEFGHIJKLMNOP'),'/?auth=1&ref=ABCDEFGHIJKLMNOP');
  for(const x of [undefined,'https://evil.example','short',['ABCDEFGHIJKLMNOP']])assert.equal(legacyLoginTarget(x),'/?auth=1');
  for(const p of ['app/login/page.tsx','app/register/page.tsx']){assert.match(source(p),/redirect\(legacyLoginTarget\(query.ref\)\)/);assert.doesNotMatch(source(p),/AuthView|PhoneAuthForm/);}
});
test('全站布局及各登录入口使用原地弹窗，登录后留在当前页面',()=>{
  const layout=source('app/layout.tsx'), modal=source('components/auth-modal.tsx'), form=source('components/phone-auth-form.tsx');
  assert.match(layout,/<AuthModalProvider>/);assert.match(layout,/<AccountControl\/>/);
  assert.match(source('components/account-control.tsx'),/<LoginLink className="nav-cta">/);
  assert.match(modal,/event.preventDefault\(\); requestLogin\(\)/);assert.match(modal,/node.showModal\(\)/);assert.match(modal,/window.location.reload\(\)/);
  assert.match(form,/onSuccess\(\)/);assert.match(form,/needsEmail &&/);assert.doesNotMatch(form,/window.location.assign/);
  for(const p of ['components/portal-client.tsx','components/free-trial.tsx','app/docs/page.tsx']){assert.match(source(p),/<LoginLink/);assert.doesNotMatch(source(p),/href="\/(login|register)"/);}
});
