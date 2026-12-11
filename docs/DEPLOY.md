# 部署与初始化

当前版本复用现有商城账户、充值体系与共享积分，请按 [YXSHOP_INTEGRATION.md](YXSHOP_INTEGRATION.md) 的 SQL、两站 SSO 配置和上线顺序执行。

1. 两站都连接现有商城数据库。执行 `sql/002_yxshop_integration.sql` 一份即可，商城仓库的 19 号 SQL 是相同副本。
2. 配置两个独立 HTTPS 域名、相同 SSO 客户端密钥和精确回调地址。
3. 分别安装依赖、测试、构建并重启商城与 VPN。VPN 使用 `bash start.sh`，Nginx 示例在 `deploy/nginx/`。
   VPN 开发和生产运行端口统一为 `3300`，Nginx 上游为 `http://127.0.0.1:3300`；本地开发地址为 `http://localhost:3300`。
4. 在商城后台“积分管理 → VPN积分管理”创建充值套餐和收款码；在 VPN 后台配置 VPN 套餐及授权节点。
5. 保留每分钟执行 `npm run subscriptions:sync` 的权益队列同步任务。
6. 生产 Node 通过可信反向代理访问，APP_ORIGIN 必须与实际 HTTPS 来源一致。订阅令牌和 SSO 回调完整 URL 不写入访问日志。

不要执行旧独立库初始化脚本，不用整库 SQL 覆盖商城。实际生产 MySQL、跨域登录、短信、收款和节点均需上线验收。

## 7天试用升级

执行 `sql/004_seven_day_trial.sql`，同步试用套餐的7天时长及说明，保留既有流量、开关、领取历史和订阅记录。服务端 `ENABLE_FREE_TRIAL=true` 后重启，再在 VPN 后台 `/admin` 开启“7天免费试用”。关闭后台开关仅停止新领取；已有权益不变。默认流量1GiB，实际使用试用套餐配置，流量耗尽或7天到期结束。
