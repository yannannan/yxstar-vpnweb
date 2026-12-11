import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

test('7天试用迁移可重复执行，保留原开关、额度和已领权益', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`CREATE TABLE vpn_plans(slug TEXT UNIQUE,name TEXT,price_cents INTEGER,duration_days INTEGER,traffic_bytes INTEGER,device_limit INTEGER,can_carry INTEGER,is_trial INTEGER,active INTEGER,description TEXT,sort_order INTEGER);
      CREATE TABLE vpn_subscriptions(user_id INTEGER,duration_days INTEGER,expires_at TEXT);
      INSERT INTO vpn_subscriptions VALUES(1,1,'2026-12-12 12:00:00');
      CREATE TABLE vpn_user_profiles(user_id INTEGER,trial_claimed INTEGER);
      INSERT INTO vpn_user_profiles VALUES(1,1);
      INSERT INTO vpn_plans VALUES('paid','正式套餐',1900,31,10000,3,1,0,1,'现有套餐',1);`);
    const sql = readFileSync(new URL('../sql/004_seven_day_trial.sql', import.meta.url), 'utf8').replace(/INSERT IGNORE/g, 'INSERT OR IGNORE');
    const paid = db.prepare("SELECT * FROM vpn_plans WHERE slug='paid'").get();
    db.exec(sql);
    const first = db.prepare("SELECT * FROM vpn_plans WHERE slug='trial'").get();
    assert.equal(first.duration_days, 7); assert.equal(first.active, 0);
    db.exec("UPDATE vpn_plans SET active=1,traffic_bytes=2147483648,device_limit=3,duration_days=1 WHERE slug='trial'");
    db.exec(sql); db.exec(sql);
    const after = db.prepare("SELECT * FROM vpn_plans WHERE slug='trial'").get();
    assert.equal(after.duration_days, 7); assert.equal(after.active, 1);
    assert.equal(after.traffic_bytes, 2147483648); assert.equal(after.device_limit, 3);
    assert.deepEqual(db.prepare("SELECT * FROM vpn_plans WHERE slug='paid'").get(), paid);
    assert.equal(db.prepare('SELECT trial_claimed FROM vpn_user_profiles').get().trial_claimed, 1);
    assert.equal(db.prepare('SELECT expires_at FROM vpn_subscriptions').get().expires_at, '2026-12-12 12:00:00');
  } finally { db.close(); }
});
