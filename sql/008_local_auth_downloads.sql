-- 2026-12-16：在现有共享用户数据库执行。只新增VPN表，不改用户ID、积分或历史订单。
-- 已有库先执行002、004、005、007；本文件可重复执行。执行前请备份。
SET NAMES utf8mb4;
SELECT id,phone,email,status,permission_type,permission_type_name,created_at FROM users LIMIT 0;
SELECT actor_id,action,target_type,target_id,description FROM vpn_audit LIMIT 0;

CREATE TABLE IF NOT EXISTS vpn_client_downloads (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '软件下载配置ID；自增主键',
  platform VARCHAR(16) NOT NULL COMMENT '系统标识；windows、macos、ios、android、ubuntu',
  client VARCHAR(24) NOT NULL COMMENT '教程客户端标识；与前端教程目录保持一致',
  label VARCHAR(80) NOT NULL COMMENT '教程中显示的下载按钮名称',
  architecture VARCHAR(32) NOT NULL COMMENT '设备架构标识；例如x64、arm64、universal、appstore',
  version VARCHAR(40) NOT NULL DEFAULT '' COMMENT '软件版本展示；不参与自动更新',
  url VARCHAR(2048) NOT NULL COMMENT '成品安装包HTTP或HTTPS直链；iOS为App Store应用详情地址，不允许源码包',
  kind ENUM('installer','store') NOT NULL DEFAULT 'installer' COMMENT '入口类型；installer成品安装包，store为iOS商店安装',
  enabled TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否公开下载按钮；1显示，0隐藏',
  sort_order INT NOT NULL DEFAULT 0 COMMENT '同一教程内按钮的排序；值越小越靠前',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '配置创建时间；UTC',
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '配置最后修改时间；UTC',
  UNIQUE KEY uq_vpn_download_variant(platform,client,architecture),
  KEY idx_vpn_download_public(platform,client,enabled,sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN本站教程的软件下载入口；由VPN运营后台配置，与商城功能模块无关';

CREATE TABLE IF NOT EXISTS vpn_login_codes (
  phone VARCHAR(64) NOT NULL PRIMARY KEY COMMENT '手机号；仅用于VPN本站验证码，不读取商城验证码表',
  code_hash CHAR(64) NOT NULL DEFAULT '' COMMENT '带VPN专用密钥的HMAC-SHA256验证码摘要；不保存明文验证码',
  browser_hash CHAR(64) NOT NULL DEFAULT '' COMMENT '发起短信的浏览器随机令牌SHA-256摘要；验证码绑定当前浏览器',
  send_id CHAR(36) NOT NULL COMMENT '本次发送任务UUID；防止延迟回调覆盖下一次发送',
  expires_at DATETIME(3) NOT NULL COMMENT '验证码到期时间；UTC，发送后5分钟',
  sent_at DATETIME(3) NOT NULL COMMENT '上次发送请求时间；UTC，至少间隔60秒',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '本次验证码错误验证次数；达到5次后不可再验证',
  ready TINYINT(1) NOT NULL DEFAULT 0 COMMENT '短信投递状态；0未确认或失败，1网关已确认发送，可进行验证',
  KEY idx_vpn_login_expiry(expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN独立短信登录注册验证码；不与商城共享验证码或认证服务';

CREATE TABLE IF NOT EXISTS vpn_auth_limits (
  bucket_hash CHAR(64) NOT NULL PRIMARY KEY COMMENT '限流范围与标识的SHA-256摘要；不保存手机号和浏览器令牌明文',
  window_start DATETIME(3) NOT NULL COMMENT '当前滚动一小时限流窗口起点；UTC',
  hits INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '窗口内预留短信发送次数；手机号最多5，浏览器10，全站200',
  KEY idx_vpn_limit_window(window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='VPN短信持久化限流；多进程共享限制，短信失败不返还发送额度';
