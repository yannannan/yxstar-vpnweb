# 部署与初始化（Linux / MySQL 8）

此流程参考 yxshop 的 Vinext + MySQL + Nginx 环境，但是完全独立的项目与数据库。

1. Linux 安装 Node.js >=22.13、npm、MySQL 8，并准备一台合法运营网络服务的服务器。
2. 在 MySQL 创建独立数据库和最小权限账户。示例：
   CREATE DATABASE yxstar_vpn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'yxstarvpn'@'127.0.0.1' IDENTIFIED BY 'YOUR_UNIQUE_PRIVATE_PASSWORD';
   GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX,REFERENCES ON yxstar_vpn.* TO 'yxstarvpn'@'127.0.0.1';
   FLUSH PRIVILEGES;
3. 从 main 克隆本仓库，执行 npm install --no-audit --no-fund。
4. cp .env.example .env.local；填 MySQL_*、APP_ORIGIN（正式HTTPS域名）。绝对不要提交 .env.local。
5. node --env-file=.env.local scripts/setup-db.mjs
6. 独立设置 VPN_ADMIN_EMAIL 与 VPN_ADMIN_PASSWORD（最少14位），执行：
   node --env-file=.env.local scripts/create-admin.mjs
   如果通过环境变量或 shell 输入密码，注意 shell 历史与进程环境泄露；建议使用临时受限环境，完成后及时清除。
7. npm run test && npm run typecheck && npm run build
8. bash start.sh；检查日志与 http://127.0.0.1:3000 的响应。
9. 在 Nginx 部署 deploy/nginx/yxstar-vpnweb.conf，替换合法域名/证书，nginx -t && systemctl reload nginx。
10. 登录 /admin，核实已合法授权的代理服务器后登记节点，初始节点默认为停用。手工验收后才能启用。
11. 建议每分钟运行权益同步：node --experimental-strip-types --env-file=.env.local scripts/sync-subscriptions.mjs
    配合 cron/systemd timer 的实际配置需要运营方完成并验收。

说明：
- 不运行原 yxshop 的 SQL 转储；两套业务数据互不覆盖。
- 付款确认目前为管理员人工核验流程，无自动支付回调。
- 生产环境必须把 Node 仅监听本地或通过防火墙限制对外访问，并仅允许可信反向代理转发必要请求头。
- APP_ORIGIN 应设为 HTTPS 站点来源，浏览器同源 POST 校验需要与之严格一致。
- nginx access_log 已在订阅 URL 路径关闭，但其他代理/CDN/监控仍须脱敏。
- 不建议复制任何公开免费代理作为收费节点。
