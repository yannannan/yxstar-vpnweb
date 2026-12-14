import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync } from 'node:fs';

const script = readFileSync(new URL('../sql/006_reference_plans.sql', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
// 在隔离内存库执行真实数据段，只转换事务及冲突语法；不执行MySQL结构DDL或访问业务库。
const seed = script.slice(script.indexOf('START TRANSACTION;'), script.indexOf('COMMIT;') + 'COMMIT;'.length)
  .replace('START TRANSACTION;', 'BEGIN TRANSACTION;')
  .replace('ON DUPLICATE KEY UPDATE slug = vpn_plans.slug;', 'ON CONFLICT(slug) DO NOTHING;');
function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE vpn_plans(id INTEGER PRIMARY KEY AUTOINCREMENT,slug TEXT UNIQUE,name TEXT,price_cents INTEGER,original_price_cents INTEGER DEFAULT 0,points_price INTEGER DEFAULT 0,duration_days INTEGER,traffic_bytes INTEGER,device_limit INTEGER,can_carry INTEGER,is_trial INTEGER DEFAULT 0,active INTEGER,description TEXT,sort_order INTEGER,is_recommended INTEGER DEFAULT 0);
    INSERT INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,active,description,sort_order) VALUES('starter','原套餐',1900,31,107374182400,2,0,1,'原说明',10);
    INSERT INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,is_trial,active,description,sort_order) VALUES('trial','免费试用',0,7,1073741824,1,0,1,0,'试用说明',99);`);
  return db;
}

test('批量SQL新增截图8档的准确现金价格、原价、天数、二进制流量及年付推荐', () => {
  const db = fixture();
  try {
    db.exec(seed);
    const plans = db.prepare("SELECT * FROM vpn_plans WHERE slug LIKE 'changyou-%' ORDER BY duration_days").all();
    assert.equal(plans.length, 8);
    const expected = [[7,198,0,15],[31,698,0,60],[93,1989,2094,180],[186,3769,4188,360],[372,7120,8376,720],[744,13402,16752,1440],[1116,18846,25128,2160],[1860,29316,41880,3600]];
    assert.deepEqual(plans.map(p => [p.duration_days,p.price_cents,p.original_price_cents,p.traffic_bytes / 1073741824]), expected);
    for (const plan of plans) { assert.equal(plan.device_limit, 0); assert.equal(plan.can_carry, 1); assert.equal(plan.points_price, 0); assert.equal(plan.active, 1); assert.equal(plan.is_trial, 0); assert.equal(plan.slug, `changyou-${plan.duration_days}d`); }
    assert.deepEqual(plans.filter(p => p.is_recommended === 1).map(p => p.duration_days), [372]);
  } finally { db.close(); }
});

test('重复导入不会新增重复行或覆盖后台后改配置、原套餐和独立试用', () => {
  const db = fixture();
  try {
    const old = db.prepare('SELECT * FROM vpn_plans ORDER BY id').all();
    db.exec(seed);
    db.exec("UPDATE vpn_plans SET price_cents=999,original_price_cents=0,points_price=70,active=0,is_recommended=1,duration_days=100 WHERE slug='changyou-31d'");
    const current = db.prepare('SELECT * FROM vpn_plans ORDER BY id').all();
    db.exec(seed); db.exec(seed);
    assert.deepEqual(db.prepare('SELECT * FROM vpn_plans ORDER BY id').all(), current);
    assert.deepEqual(db.prepare("SELECT * FROM vpn_plans WHERE slug IN ('starter','trial') ORDER BY id").all(), old);
    const mallCopy = new URL('../../yxshop/yxshopdev/sql/23_vpn_reference_plans_20261214.sql', import.meta.url);
    if (existsSync(mallCopy)) assert.equal(readFileSync(mallCopy, 'utf8').replaceAll('\r\n', '\n'), script);
  } finally { db.close(); }
});
