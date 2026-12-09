-- LEGACY standalone schema only. For shared mall accounts use 002_yxshop_integration.sql instead.
-- YXStar VPN standalone MySQL 8 schema. Never run against the existing yxshop database.
-- All financial amounts are integer cents; traffic is integer bytes.
CREATE TABLE IF NOT EXISTS vpn_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '旧独立版VPN用户ID；不能直接作为商城用户ID',
  email VARCHAR(190) NOT NULL UNIQUE COMMENT '旧版登录邮箱；唯一',
  password_hash VARCHAR(255) NOT NULL COMMENT '旧版scrypt密码哈希；不是明文密码',
  display_name VARCHAR(100) NOT NULL DEFAULT '' COMMENT '旧版用户显示名称',
  role ENUM('user','admin') NOT NULL DEFAULT 'user' COMMENT '旧版账户角色；user普通用户，admin管理员',
  referral_code VARCHAR(24) NOT NULL UNIQUE COMMENT '旧版VPN邀请码；唯一',
  referred_by BIGINT UNSIGNED NULL COMMENT '旧版推荐人VPN用户ID',
  trial_claimed TINYINT(1) NOT NULL DEFAULT 0 COMMENT '旧版试用领取标记；0未领取，1已领取',
  status ENUM('active','disabled') NOT NULL DEFAULT 'active' COMMENT '旧版账户状态；active正常，disabled停用',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '旧版账户创建时间；UTC时间',
  INDEX idx_referrer(referred_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='历史独立版VPN账户表；共享模式不新建或使用此表';
CREATE TABLE IF NOT EXISTS vpn_sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY COMMENT '会话令牌的SHA-256哈希；不保存原始Cookie令牌',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '登录用户ID；关联用户主表',
  expires_at DATETIME(3) NOT NULL COMMENT '会话到期时间；UTC时间，到期后不可登录',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '会话签发时间；UTC时间',
  INDEX idx_session_user(user_id),
  INDEX idx_session_expiry(expires_at),
  CONSTRAINT fk_vpn_session_user FOREIGN KEY (user_id) REFERENCES vpn_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN独立域名登录会话；只保存令牌哈希';
CREATE TABLE IF NOT EXISTS vpn_plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '套餐ID；自增主键',
  slug VARCHAR(64) NOT NULL UNIQUE COMMENT '套餐唯一英文标识；例如starter或trial',
  name VARCHAR(120) NOT NULL COMMENT '套餐显示名称',
  price_cents BIGINT UNSIGNED NOT NULL COMMENT '现金售价；单位人民币分，100分等于1元',
  duration_days INT UNSIGNED NOT NULL COMMENT '权益有效时长；单位天，试用的实际截止时间单独设置',
  traffic_bytes BIGINT UNSIGNED NOT NULL COMMENT '套餐原始流量额度；单位字节，1GiB等于1073741824字节',
  device_limit INT UNSIGNED NOT NULL DEFAULT 2 COMMENT '声明的设备额度；当前不代表已实现并发强制限制',
  can_carry TINYINT(1) NOT NULL DEFAULT 0 COMMENT '剩余原始流量继承开关；0不允许，1允许',
  is_trial TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否为试用套餐；0正式套餐，1试用套餐',
  active TINYINT(1) NOT NULL DEFAULT 1 COMMENT '套餐上架状态；0停用，1启用',
  description VARCHAR(500) NOT NULL DEFAULT '' COMMENT '套餐介绍及运营说明',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '展示排序值；数字越小越靠前',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '套餐创建时间；UTC时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='历史独立版VPN现金订阅套餐配置；不含共享积分价格';
CREATE TABLE IF NOT EXISTS vpn_orders (
  id CHAR(36) NOT NULL PRIMARY KEY COMMENT 'VPN订单UUID；积分兑换同时作为幂等任务编号',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '购买用户ID；关联用户主表',
  plan_id BIGINT UNSIGNED NOT NULL COMMENT '订购套餐ID；关联vpn_plans.id',
  amount_cents BIGINT UNSIGNED NOT NULL COMMENT '本单现金金额快照；单位人民币分，积分兑换为0',
  status ENUM('pending','paid','rejected','cancelled') NOT NULL DEFAULT 'pending' COMMENT '订单状态；pending待核验，paid已开通，rejected已拒绝，cancelled已取消',
  payment_method VARCHAR(32) NOT NULL DEFAULT 'manual' COMMENT '支付方式；manual人工核验，points共享积分兑换',
  receipt_reference VARCHAR(100) NOT NULL DEFAULT '' COMMENT '人工核验凭据或收款参考编号',
  paid_at DATETIME(3) NULL COMMENT '收款核验或积分兑换完成时间；UTC时间',
  reviewed_by BIGINT UNSIGNED NULL COMMENT '核验管理员用户ID；自动积分兑换时可为空',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '订单创建时间；UTC时间',
  INDEX idx_orders_user(user_id,created_at),
  INDEX idx_orders_status(status,created_at),
  CONSTRAINT fk_vpn_order_user FOREIGN KEY (user_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_order_plan FOREIGN KEY (plan_id) REFERENCES vpn_plans(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='历史独立版VPN现金套餐订单；共享模式使用002迁移';
CREATE TABLE IF NOT EXISTS vpn_subscriptions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '订阅权益ID；自增主键',
  user_id BIGINT UNSIGNED NOT NULL COMMENT '权益所属用户ID；关联用户主表',
  plan_id BIGINT UNSIGNED NOT NULL COMMENT '权益来源套餐ID；关联vpn_plans.id',
  order_id CHAR(36) NULL UNIQUE COMMENT '来源VPN订单UUID；试用时可为空，同一订单仅生成一份权益',
  status ENUM('queued','active','expired') NOT NULL DEFAULT 'queued' COMMENT '权益状态；queued排队，active生效中，expired到期或用尽',
  duration_days INT UNSIGNED NOT NULL COMMENT '下单时的有效天数快照',
  base_bytes BIGINT UNSIGNED NOT NULL COMMENT '原始流量额度快照；单位字节',
  inherited_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '从前一套餐继承的原始剩余流量；单位字节，不再次继承',
  used_bytes BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当前累计已使用流量；单位字节，继承部分优先消耗',
  can_carry TINYINT(1) NOT NULL DEFAULT 0 COMMENT '本份权益的流量继承规则快照；0关闭，1允许',
  starts_at DATETIME(3) NULL COMMENT '权益实际开始时间；UTC时间，排队中为空',
  expires_at DATETIME(3) NULL COMMENT '权益实际到期时间；UTC时间，试用可按小时设置',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '权益入队或创建时间；UTC时间',
  INDEX idx_sub_user_status(user_id,status,id),
  CONSTRAINT fk_vpn_sub_user FOREIGN KEY (user_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_sub_plan FOREIGN KEY (plan_id) REFERENCES vpn_plans(id),
  CONSTRAINT fk_vpn_sub_order FOREIGN KEY (order_id) REFERENCES vpn_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN用户权益队列；保存独立原始流量和一次性继承流量';
CREATE TABLE IF NOT EXISTS vpn_subscription_tokens (
  token_hash CHAR(64) NOT NULL PRIMARY KEY COMMENT '订阅访问令牌的SHA-256哈希；原始链接仅签发时展示',
  user_id BIGINT UNSIGNED NOT NULL UNIQUE COMMENT '订阅地址所属用户ID；同一用户唯一',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '当前订阅令牌签发或轮换时间；UTC时间',
  revoked_at DATETIME(3) NULL COMMENT '令牌撤销时间；为空表示未撤销',
  CONSTRAINT fk_vpn_token_user FOREIGN KEY (user_id) REFERENCES vpn_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN客户端订阅地址访问令牌；每个用户仅保留当前令牌哈希';
CREATE TABLE IF NOT EXISTS vpn_nodes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '节点ID；自增主键',
  name VARCHAR(100) NOT NULL COMMENT '客户端展示的节点名称',
  country VARCHAR(80) NOT NULL COMMENT '节点国家或地区名称',
  server VARCHAR(255) NOT NULL COMMENT '代理服务器域名或IP地址',
  port SMALLINT UNSIGNED NOT NULL COMMENT '代理监听端口；取值1至65535',
  protocol ENUM('http','socks5') NOT NULL COMMENT '代理协议；http或socks5',
  upstream_username VARCHAR(255) NULL COMMENT '上游认证用户名预留字段；当前后台只配置无认证节点',
  upstream_password VARCHAR(255) NULL COMMENT '上游认证密码预留字段；当前后台不接收或写入代理密码',
  enabled TINYINT(1) NOT NULL DEFAULT 0 COMMENT '节点启用状态；0停用，1允许下发',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '节点展示排序；数字越小越靠前',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '节点配置创建时间；UTC时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN订阅可下发的授权代理节点配置';
CREATE TABLE IF NOT EXISTS vpn_usage_events (
  event_id VARCHAR(120) NOT NULL PRIMARY KEY COMMENT '流量事件唯一编号；由可信上报端生成，用于幂等去重',
  subscription_id BIGINT UNSIGNED NOT NULL COMMENT '本次流量计入的订阅权益ID；关联vpn_subscriptions.id',
  node_id BIGINT UNSIGNED NULL COMMENT '流量来源节点ID；兼容历史记录可为空',
  delta_bytes BIGINT UNSIGNED NOT NULL COMMENT '本次新增使用流量；单位字节，必须为正数',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '服务器接收并记录事件的时间；UTC时间',
  INDEX idx_usage_subscription(subscription_id),
  CONSTRAINT fk_vpn_usage_sub FOREIGN KEY (subscription_id) REFERENCES vpn_subscriptions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='可信节点流量上报事件；按事件编号去重，防止重复计费';
CREATE TABLE IF NOT EXISTS vpn_referral_credits (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '返佣记录ID；自增主键',
  referrer_id BIGINT UNSIGNED NOT NULL COMMENT '推荐人用户ID；关联用户主表',
  referred_user_id BIGINT UNSIGNED NOT NULL COMMENT '被推荐购买者的用户ID',
  order_id CHAR(36) NOT NULL UNIQUE COMMENT '返佣来源VPN订单UUID；每笔订单仅记账一次',
  commission_bps INT UNSIGNED NOT NULL COMMENT '返佣比例；单位基点，10000表示100%，1000表示10%',
  commission_cents BIGINT UNSIGNED NOT NULL COMMENT '返佣金额；单位人民币分，计算后向下取整',
  status ENUM('accrued','approved','paid','reversed') NOT NULL DEFAULT 'accrued' COMMENT '账簿状态；accrued待结算，approved待支付，paid已支付，reversed已冲回',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '返佣入账时间；UTC时间',
  INDEX idx_referral_owner(referrer_id,status),
  CONSTRAINT fk_vpn_referral_user FOREIGN KEY (referrer_id) REFERENCES vpn_users(id),
  CONSTRAINT fk_vpn_referral_order FOREIGN KEY (order_id) REFERENCES vpn_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN现金套餐订单返佣账簿；不等同于共享积分钱包或实际提现';
CREATE TABLE IF NOT EXISTS vpn_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '审计记录ID；自增主键',
  actor_id BIGINT UNSIGNED NULL COMMENT '操作管理员用户ID；系统操作可为空',
  action VARCHAR(80) NOT NULL COMMENT '操作代码；例如order.approve或set-plan-points',
  target_type VARCHAR(64) NOT NULL COMMENT '被操作对象类型；例如order或admin',
  target_id VARCHAR(120) NOT NULL COMMENT '被操作对象的业务编号',
  description VARCHAR(300) NOT NULL DEFAULT '' COMMENT '补充审计说明；不得写入密码或完整订阅令牌',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '审计事件发生时间；UTC时间',
  INDEX idx_audit_time(created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN后台管理与订单核验操作审计记录';
-- Illustrative, editable demo prices, NOT Devpn actual prices.
INSERT IGNORE INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,active,description,sort_order)
VALUES
('starter','轻享月付',1900,31,107374182400,2,0,1,'每31天 100 GiB · 演示价格',10),
('plus','畅享月付',3900,31,322122547200,4,1,1,'每31天 300 GiB · 支持流量继承',20),
('year','年度优选',29900,372,2147483648000,6,1,1,'372天 2000 GiB · 支持流量继承',30);

-- Rate limit repeated login attempts for a given identity + trusted edge IP.
CREATE TABLE IF NOT EXISTS vpn_login_attempts (
  subject_hash CHAR(64) NOT NULL PRIMARY KEY COMMENT '限流主体哈希；由登录身份和可信来源IP生成',
  attempt_count INT UNSIGNED NOT NULL COMMENT '当前限流窗口内的尝试次数',
  reset_at DATETIME(3) NOT NULL COMMENT '当前限流窗口重置时间；UTC时间',
  INDEX idx_login_attempt_expiry(reset_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='历史独立版VPN登录限流表；共享模式改用商城单点登录';
INSERT IGNORE INTO vpn_plans(slug,name,price_cents,duration_days,traffic_bytes,device_limit,can_carry,is_trial,active,description,sort_order)
VALUES('trial','一次试用',0,1,1073741824,1,0,1,0,'试用默认关闭，需审核后由运营方启用',0);
