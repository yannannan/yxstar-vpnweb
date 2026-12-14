# 畅游VPN 订阅商业平台 · Changyou VPN Web

**V1.0 业务 MVP**，采用 [yxshop](https://github.com/yannannan/yxshop) 的 React 19 / Next.js 16 / Vinext / Vite / TypeScript / MySQL 8 / Nginx 技术体系，现已改造为连接现有商城数据库，复用用户、充值订单、收款码、积分钱包与流水。商业模式参考 [Devpn](https://devpn.github.io/) 公开的套餐、邀请和订阅体系。品牌、界面与代码均为独立设计，非 Devpn 官方项目。

## 功能

- 前台：首页、套餐、教程、试用状态、服务条款与隐私草案。
- 会员：商城账户跨域单点登录、HttpOnly 独立站点会话，订阅与订单管理。
- 商业：套餐购买订单、后台人工付款核验、套餐排队、31天/372天等可配置周期、一次性流量继承。
- 推广：邀请码、10%–35%阶梯返佣账本；不支持自动提现。
- 运营：套餐、节点、订单管理；只允许手动配置无认证 HTTP/SOCKS5 节点。
- 订阅：一次性展示可轮换的 Clash YAML 链接，后端只存订阅 token 哈希。
- 流量：带服务密钥的使用量上报和事件幂等接口；实际节点与网关尚未对接。

## 共享账户与积分部署

先阅读 [共享账户、充值和积分部署说明](docs/YXSHOP_INTEGRATION.md)。在现有商城数据库执行 `sql/002_yxshop_integration.sql`，配置两个站点的 SSO 参数并分别构建部署。不要再创建独立用户库，也不要执行旧的 `sql/001_init.sql`。

VPN 有自己的 `/points` 充值与收银台；两站共用同一余额和流水。商城后台“积分管理”包含“商城积分管理”“VPN积分管理”两个子菜单。管理员仍使用商城超级管理员身份。

验证：`npm run test`、`npm run typecheck`、`npm run build`。数据库初始化、真实域名和收款验收由部署环节完成。

## 本地启动

在项目目录运行 `pnpm run dev`（或 `npm run dev`），访问 `http://localhost:3300`。生产构建后使用 `npm start` 或 Linux 的 `bash start.sh`，监听端口同为 `3300`，Nginx 示例也已对应此端口。

首页使用系统字体，不依赖 Google Fonts 等外部字体服务。开发模式首次打开页面时会按需编译；如需查看生产运行效果，先执行 `pnpm run build`，再执行 `pnpm start`。

本地环境的 `APP_ORIGIN` 使用 `http://localhost:3300`；本地 SSO 联调时，商城回调地址相应配置为 `http://localhost:3300/api/auth/sso/callback`。生产环境仍填写实际 HTTPS 域名。

## 网站入口

| 页面 | 路由 |
| --- | --- |
| 官网 | / |
| 套餐 | /plans |
| 注册登录 | /register、/login |
| 用户中心 | /dashboard |
| VPN充值与共享积分 | /points |
| 邀请返佣 | /invite |
| 教程 | /docs |
| 试用介绍 | /free |
| 运营后台 | /admin |

## 重要限制

目前是可进一步验收的**订阅业务代码初版**：没有真实 VPN 节点服务、自动支付网关、支付退款、邮箱验证、反机器人完整防护、设备并发限制、Reality/Hysteria2 和 TUN。试用功能默认关闭。没有已授权节点时订阅会明确返回不可用，不能伪造可用网络线路。模拟套餐价格不代表 Devpn 的实际售价。

正式经营前，需要完成线下/线上全链路验收、经营资质评估、支付签约、数据保护与用户权益条款。更多说明见 [产品范围](docs/PRODUCT_SCOPE.md) 和 [部署文档](docs/DEPLOY.md)。

分支约定：固定在 dev 开发；验证后由助手提交、推送并合并到 main。交付后本地切换到 main，执行 `git pull --ff-only origin main` 拉取最新代码，用户可以直接运行测试；下次开发前再切回 dev。聊天窗口迁移交接 Markdown **绝不上传 GitHub**。

## 7天免费试用与首页（2026-12-11）

首页导航为首页、免费7天试用、订阅套餐、使用教程、个人中心、登录/注册。共享积分入口保留在个人中心及使用教程的共享积分说明中。

已有数据库请执行 `sql/004_seven_day_trial.sql`。它只同步试用套餐说明与7天时长，不修改已领取订阅、不重置领取次数、不自动开放试用。新数据库执行002后也需执行004。

试用需服务端 `ENABLE_FREE_TRIAL=true` 并重启服务，再由 VPN `/admin` 的“7天免费试用”开关控制领取。两个开关默认关闭；`/free` 显示实际开放状态并提供领取入口。每账户一次，默认流量仍为1GiB（已有套餐配置保留）；有效期自领取起7天，流量用尽会提前结束。SQL未对生产数据库自动执行。

Clash Verge猫图标、Hiddify官方图标和九国旗帜均本地提供，来源与上游许可见 `public/ASSET_SOURCES.md`。首页两个客户端入口分别链接至 `/docs?platform=windows&client=clash#tutorial` 与 `/docs?platform=windows&client=hiddify#tutorial` 的使用教程。Hiddify图标未经修改，来源为 https://github.com/hiddify/hiddify-app 。

教程页采用系统目录与文章左右布局，包含 Windows、macOS、iOS/iPadOS、Android、Ubuntu 五组及21个客户端子菜单。系统和客户端选择保存在URL中，支持直接访问、刷新、前进和后退；手机端可展开教程目录。旧的 `#clients`、`#clash-verge`、`#hiddify`、`#connect`、`#subscribe` 与 `#shared-points` 入口保留。

教程明确区分本站Clash订阅与其他协议：AnyConnect、PPTP未提供服务端，原生sing-box需要其专用配置，相关页面提供适用条件和可用替代教程。下载与说明仅链接各客户端官方项目或文档；不分发安装包、不新增协议接口，本次无需数据库SQL。首页首屏斜向扫光使用纯CSS，在减少动态效果设置下关闭。
