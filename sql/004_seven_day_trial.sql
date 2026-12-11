-- 宇星脉通VPN：7天免费试用套餐升级（2026-12-11）
-- 在现有共享商城数据库执行；须先完成 002_yxshop_integration.sql。
-- 可重复执行。不修改已有订阅、领取标记、流量额度和启停状态，不重发已领权益。
-- 未有试用套餐时新增一条关闭状态的7天/1GiB配置。
INSERT IGNORE INTO vpn_plans
  (slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,is_trial,active,description,sort_order)
VALUES
  ('trial','7天免费试用',0,7,1073741824,5,0,1,0,'每账号一次，领取后7天内使用；流量用尽或到期结束，后台控制开放状态',0);

-- 已有试用套餐仅更新时长、名称与说明，保留运营方的流量、设备额度和开关。
UPDATE vpn_plans
SET name='7天免费试用', duration_days=7,
    description='每账号一次，领取后7天内使用；流量用尽或到期结束，后台控制开放状态'
WHERE slug='trial' AND is_trial=1;

SELECT slug,name,duration_days,traffic_bytes,device_limit,active
FROM vpn_plans WHERE slug='trial' AND is_trial=1;
