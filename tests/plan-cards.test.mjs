import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';
import { publicPlan, planTraffic, priceParts } from '../lib/plans.ts';

const require = createRequire(import.meta.url), exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../components/subscription-plan-card.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 } }).outputText, { exports, require: name => name === '@/lib/plans' ? { planTraffic, priceParts } : require(name) });
const { SubscriptionPlanCard } = exports;
function children(node) { if (!node || typeof node !== 'object') return []; return [node, ...React.Children.toArray(node.props?.children).flatMap(children)]; }
function text(node) { return typeof node === 'string' || typeof node === 'number' ? String(node) : React.Children.toArray(node?.props?.children).map(text).join(''); }
const row = { id: 17, slug: 'existing', name: '现有套餐', price_cents: '1980', points_price: '60', duration_days: 31, traffic_bytes: '107374182400', device_limit: 3, can_carry: 1, description: '保留现有说明', internal_secret: 'not-public' };

test('旧套餐未升级展示字段时保留原售价及权益，不泄露未知字段或自动推荐', () => {
  const plan = publicPlan(row); assert.equal(plan.price_cents, 1980); assert.equal(plan.traffic_bytes, 100 * 1073741824); assert.ok(!('points_price' in plan)); assert.equal(plan.original_price_cents, 0); assert.equal(plan.is_recommended, 0); assert.ok(!('internal_secret' in plan));
  const tree = SubscriptionPlanCard({ plan, disabled: false, busy: false, onBuy() {} }); assert.ok(text(tree).includes('现有套餐')); assert.ok(text(tree).includes('100.00 GiB')); assert.ok(text(tree).includes('3 台')); assert.ok(!text(tree).includes('推荐'));
});

test('人民币售价、推荐及继承由后台决定，购买只传金额且没有积分入口', () => {
  const calls = [], plan = {...publicPlan({ ...row, original_price_cents: 2200, is_recommended: 1, can_carry: 0 }),paymentReady:true};
  const tree = SubscriptionPlanCard({ plan, disabled: false, busy: false, onBuy: (...args) => calls.push(args) });
  assert.ok(text(tree).includes('推荐')); assert.ok(text(tree).includes('9.0折')); assert.ok(text(tree).includes('不支持'));
  const buttons = children(tree).filter(node => node.type === 'button'); buttons[0].props.onClick(); assert.deepEqual(calls, [[17, 1980]]); assert.equal(buttons.length, 1);
  const disabled = SubscriptionPlanCard({ plan, disabled: true, busy: true, onBuy() {} }); assert.ok(children(disabled).filter(node => node.type === 'button').every(node => node.props.disabled));
  const cashOnly = SubscriptionPlanCard({ plan: { ...plan, paymentReady: false }, disabled: false, busy: false, onBuy() {} }); assert.equal(children(cashOnly).filter(node => node.type === 'button').length, 1);
});

test('价格的小数位及二进制流量单位保持准确', () => {
  assert.deepEqual(priceParts(198), ['1', '98']); assert.deepEqual(priceParts(0), ['0', '00']); assert.deepEqual(priceParts(1000000000), ['10000000', '00']);
  assert.equal(planTraffic(15 * 1073741824), '15.00 GiB'); assert.equal(planTraffic(1440 * 1073741824), '1.41 TiB');
});

test('0设备额度显示无限制，五年套餐及大流量按配置显示', () => {
  const plan = publicPlan({ ...row, duration_days: 1860, device_limit: 0, traffic_bytes: 3600 * 1073741824 });
  const tree = SubscriptionPlanCard({ plan, disabled: false, busy: false, onBuy() {} });
  assert.ok(text(tree).includes('无限制')); assert.ok(text(tree).includes('1860')); assert.ok(text(tree).includes('3.52 TiB')); assert.ok(!text(tree).includes('0 台'));
});
