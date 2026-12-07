# 宇星 VPN 订阅商业平台 · YXStar VPN Web

**V1.0 业务 MVP**，采用 [yxshop](https://github.com/yannannan/yxshop) 的 React 19 / Next.js 16 / Vinext / Vite / TypeScript / MySQL 8 / Nginx 技术体系，但建立独立 yxstar_vpn 数据库，不复制原商城业务数据。商业模式参考 [Devpn](https://devpn.github.io/) 公开的套餐、邀请和订阅体系。品牌、界面与代码均为独立设计，非 Devpn 官方项目。

## 功能

- 前台：首页、套餐、教程、试用状态、服务条款与隐私草案。
- 会员：邮箱注册登录、scrypt 密码哈希、HttpOnly 会话，订阅与订单管理。
- 商业：套餐购买订单、后台人工付款核验、套餐排队、31天/372天等可配置周期、一次性流量继承。
- 推广：邀请码、10%–35%阶梯返佣账本；不支持自动提现。
- 运营：套餐、节点、订单管理；只允许手动配置无认证 HTTP/SOCKS5 节点。
- 订阅：一次性展示可轮换的 Clash YAML 链接，后端只存订阅 token 哈希。
- 流量：带服务密钥的使用量上报和事件幂等接口；实际节点与网关尚未对接。

## Linux 与 MySQL 初始化

1. 使用 Node.js >=22.13 与 MySQL 8，创建**独立**数据库 yxstar_vpn。
2. 运行 npm install --no-audit --no-fund。
3. 将 .env.example 复制为 .env.local，设置 MYSQL_* 与 APP_ORIGIN。
4. 运行 npm run db:setup。
5. 在受限的本地终端临时提供 VPN_ADMIN_EMAIL、VPN_ADMIN_PASSWORD（至少14字符），运行 npm run admin:create。
6. 运行 npm run test、npm run typecheck、npm run build。
7. 运行 npm run dev（本地）或 bash start.sh（Linux生产进程），按 docs/DEPLOY.md 配置 Nginx HTTPS。
8. 以定时任务执行 npm run subscriptions:sync，推进已过期/用尽套餐的排队权益。

## 网站入口

| 页面 | 路由 |
| --- | --- |
| 官网 | / |
| 套餐 | /plans |
| 注册登录 | /register、/login |
| 用户中心 | /dashboard |
| 邀请返佣 | /invite |
| 教程 | /docs |
| 试用介绍 | /free |
| 运营后台 | /admin |

## 重要限制

目前是可进一步验收的**订阅业务代码初版**：没有真实 VPN 节点服务、自动支付网关、支付退款、邮箱验证、反机器人完整防护、设备并发限制、Reality/Hysteria2 和 TUN。试用功能默认关闭。没有已授权节点时订阅会明确返回不可用，不能伪造可用网络线路。模拟套餐价格不代表 Devpn 的实际售价。

正式经营前，需要完成线下/线上全链路验收、经营资质评估、支付签约、数据保护与用户权益条款。更多说明见 [产品范围](docs/PRODUCT_SCOPE.md) 和 [部署文档](docs/DEPLOY.md)。

分支约定：dev 开发、main 验收。聊天窗口迁移交接 Markdown **绝不上传 GitHub**。
