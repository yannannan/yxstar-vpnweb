import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('教程及页脚宣传账号双向互通并提供数字服务中心外链',()=>{
 for(const p of ['app/layout.tsx','app/docs/page.tsx']){const s=read(p);assert.match(s,/宇星脉通数字服务中心/);assert.match(s,/账号互通/);assert.match(s,/VPN 账号.*登录/);assert.match(s,/href="https:\/\/www\.yxstar\.shop"/);assert.doesNotMatch(s,/人民币/);}
});
test('公开套餐与账号宣传不使用人民币文案，保留购买入口',()=>{
 for(const p of ['components/portal-client.tsx','components/shared-points.tsx','components/free-trial.tsx','components/cash-checkout.tsx','components/subscription-plan-card.tsx'])assert.doesNotMatch(read(p),/人民币/);
 assert.match(read('app/docs/page.tsx'),/href="\/plans"/);
});
