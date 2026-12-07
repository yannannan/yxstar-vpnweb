-- YXStar VPN standalone MySQL 8 schema. Never run against the existing yxshop database.
-- All financial amounts are integer cents; traffic is integer bytes.
CREATE TABLE IF NOT EXISTS vpn_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL DEFAULT '',
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  referral_code VARCHAR(24) NOT NULL UNIQUE,
  referred_by BIGINT UNSIGNED NULL,
  trial_claimed TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_referrer(referred_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_session_user(user_id), INDEX idx_session_expiry(expires_at),
  CONSTRAINT fk_vpn_session_user FOREIGN KEY (user_id) REFERENCES vpn_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  price_cents BIGINT UNSIGNED NOT NULL,
  duration_days INT UNSIGNED NOT NULL,
  traffic_bytes BIGINT UNSIGNED NOT NULL,
  device_limit INT UNSIGNED NOT NULL DEFAULT 2,
  can_carry TINYINT(1) NOT NULL DEFAULT 0,
  is_trial TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  description VARCHAR(500) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_orders (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  plan_id BIGINT UNSIGNED NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  status ENUM('pending','paid','rejected','cancelled') NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(32) NOT NULL DEFAULT 'manual',
  receipt_reference VARCHAR(100) NOT NULL DEFAULT '',
  paid_at DATETIME(3) NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_orders_user(user_id,created_at), INDEX idx_orders_status(status,created_at),
  CONSTRAINT fk_vpn_order_user FOREIGN KEY (user_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_order_plan FOREIGN KEY (plan_id) REFERENCES vpn_plans(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_subscriptions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  plan_id BIGINT UNSIGNED NOT NULL,
  order_id CHAR(36) NULL UNIQUE,
  status ENUM('queued','active','expired') NOT NULL DEFAULT 'queued',
  duration_days INT UNSIGNED NOT NULL,
  base_bytes BIGINT UNSIGNED NOT NULL,
  inherited_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  used_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  can_carry TINYINT(1) NOT NULL DEFAULT 0,
  starts_at DATETIME(3) NULL,
  expires_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_sub_user_status(user_id,status,id),
  CONSTRAINT fk_vpn_sub_user FOREIGN KEY (user_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_sub_plan FOREIGN KEY (plan_id) REFERENCES vpn_plans(id),
  CONSTRAINT fk_vpn_sub_order FOREIGN KEY (order_id) REFERENCES vpn_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_subscription_tokens (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  revoked_at DATETIME(3) NULL,
  CONSTRAINT fk_vpn_token_user FOREIGN KEY (user_id) REFERENCES vpn_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_nodes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  country VARCHAR(80) NOT NULL,
  server VARCHAR(255) NOT NULL,
  port SMALLINT UNSIGNED NOT NULL,
  protocol ENUM('http','socks5') NOT NULL,
  upstream_username VARCHAR(255) NULL,
  upstream_password VARCHAR(255) NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_usage_events (
  event_id VARCHAR(120) NOT NULL PRIMARY KEY,
  subscription_id BIGINT UNSIGNED NOT NULL,
  node_id BIGINT UNSIGNED NULL,
  delta_bytes BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_usage_subscription(subscription_id),
  CONSTRAINT fk_vpn_usage_sub FOREIGN KEY (subscription_id) REFERENCES vpn_subscriptions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_referral_credits (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  referrer_id BIGINT UNSIGNED NOT NULL,
  referred_user_id BIGINT UNSIGNED NOT NULL,
  order_id CHAR(36) NOT NULL UNIQUE,
  commission_bps INT UNSIGNED NOT NULL,
  commission_cents BIGINT UNSIGNED NOT NULL,
  status ENUM('accrued','approved','paid','reversed') NOT NULL DEFAULT 'accrued',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_referral_owner(referrer_id,status),
  CONSTRAINT fk_vpn_referral_user FOREIGN KEY (referrer_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_referral_order FOREIGN KEY (order_id) REFERENCES vpn_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS vpn_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(120) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_audit_time(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Illustrative, editable demo prices, NOT Devpn actual prices.
INSERT IGNORE INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,active,description,sort_order)
VALUES
('starter','轻享月付',1900,31,107374182400,2,0,1,'每31天 100 GiB · 演示价格',10),
('plus','畅享月付',3900,31,322122547200,4,1,1,'每31天 300 GiB · 支持流量继承',20),
('year','年度优选',29900,372,2147483648000,6,1,1,'372天 2000 GiB · 支持流量继承',30);

-- Rate limit repeated login attempts for a given identity + trusted edge IP.
CREATE TABLE IF NOT EXISTS vpn_login_attempts (
  subject_hash CHAR(64) NOT NULL PRIMARY KEY,
  attempt_count INT UNSIGNED NOT NULL,
  reset_at DATETIME(3) NOT NULL,
  INDEX idx_login_attempt_expiry(reset_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,is_trial,active,description,sort_order)
VALUES('trial','一次试用',0,1,1073741824,1,0,1,0,'试用默认关闭，需审核后由运营方启用',0);
