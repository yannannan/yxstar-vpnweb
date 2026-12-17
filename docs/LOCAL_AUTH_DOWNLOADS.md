# VPN本站认证、后台与软件下载

2026-12-16教程补全：当前库已有009的16条记录。新增Ubuntu ARM64 mihomo下载可执行 `sql/010_tutorial_download_completion.sql`；其余未取得可靠直链的项目保留空白。完整核对表见[教程补全记录](TUTORIAL_AUDIT_20261216.md)。

2026-12-16。本次代码全部在 `yxstar-vpnweb`，没有修改商城项目。VPN启动端口仍为3300。

## 执行顺序

1. 已有库先确认002、004、005、007已执行；随后在同一个共享数据库执行 `sql/008_local_auth_downloads.sql`。
2. 执行 `sql/009_official_client_downloads.sql` 可一次添加16条官方安装包/商店入口；重复执行不覆盖后台改过的配置。也可只执行008后从VPN后台手动配置。
3. 在VPN私有环境文件配置下述短信参数。本机开发需要故障回退时另设VPN_SMS_DEMO_ENABLED=true，然后运行 `pnpm run dev`；生产需构建、启动并配置HTTPS。
4. 在任意门户页面点击右上角登录/注册，原地弹出手机号登录窗口，使用真实短信；本机开发可启用通道故障后的随机本地码。旧 `/login`、`/register?ref=...` 链接兼容跳转到首页并自动打开弹窗，保留有效邀请码。首次使用的新手机号需邮箱；已有商城账户复用原users.id，不改变原邮箱和权限。共享users.permission_type=10002的有效用户可进入 `/admin`。
5. 打开 `/admin?section=downloads`，选择系统，在对应教程板块新增或编辑下载地址。点击「查看前台教程」检查按钮，关闭配置会隐藏按钮。

本次交付没有执行真实数据库迁移、发送真实短信或进行真实付款。旧商城后台不是VPN运行依赖，可以独立部署VPN；仍需连接共享身份/积分所在的MySQL数据库。

## 短信参数

| 参数 | 用途 |
| --- | --- |
| APP_ORIGIN | 本站完整来源，本地为http://localhost:3300，生产为实际HTTPS域名，不带路径 |
| VPN_AUTH_CODE_SECRET | VPN独立随机密钥，至少32字符。不要复用数据库密码或商城SSO密钥 |
| SMS_API_URL | 与商城同名的短信网关参数，默认http://127.0.0.1:9268/api/sms/send，不调用商城认证接口 |
| VPN_SMS_API_URL | 可选VPN专用网关覆盖，优先于SMS_API_URL；生产远程网关要求HTTPS |
| VPN_SMS_DEMO_ENABLED | 默认false；true且NODE_ENV=development、请求与APP_ORIGIN均为本机地址时，通道失败才生成随机本地码 |
| VPN_SMS_API_TOKEN | 可选Bearer令牌，服务端请求网关时使用 |
| MALL_ORIGIN | 只用于商城积分查看外链，不参与本站认证 |

网关请求：POST JSON `{ "mobile": "手机号", "message": "含6位验证码的短信正文", "dstime": "" }`。
网关成功必须同时为HTTP成功状态及JSON `{ "code": 0 }`（也接受字符串"0"）。超时15秒，禁止重定向。真实通道正常时不向浏览器返回验证码。生产失败返回503；仅显式启用的本机开发会在断网、超时、HTTP错误、网关业务错误或无效JSON时生成新的随机6位本地码，返回fallback与demoCode并自动填入。不是固定888888。限流、密钥或数据库错误不会被当成短信故障回退。

验证码在VPN独立表里只保存HMAC摘要，绑定当前浏览器的HttpOnly令牌，5分钟到期，错误5次锁定，成功后一次性消费。登录注册、VPN资料及会话签发同事务，失败回滚。短信发送同号码至少间隔60秒；滚动小时内同号码最多5次、同浏览器10次、全站200次。限流表在MySQL中共享，多进程一致；失败请求不返回已预留额度。公网部署仍可在反向代理按实际业务配置流量限制。

全站登录/注册弹窗初始隐藏邮箱，支持关闭、Esc 与点击遮罩关闭，登录成功关闭弹窗并刷新当前页面；受保护的门户接口返回401时提示登录弹窗，不自动重试购买或领取等写入操作。成功发送短信后由 VPN 自己查询共享 `users.phone` 并返回 `registered`，仅未注册手机号显示必填邮箱，切换手机号清除旧验证码、邮箱与注册状态。验证时仍由服务端重新判断用户是否存在；既有邮箱不覆盖。该交互与商城一致，发送成功后返回的布尔状态可能暴露账号是否存在，继续使用持久化发送限流，不增加独立手机号查询接口；真实短信路径不返回验证码；仅本机开发的已启用回退会返回本地随机码。

原 `/api/auth/sso/start`、callback仅作为旧收藏链接兼容，重定向本站登录，不交换商城授权码；已有有效VPN会话继续有效。两站Cookie各自独立，登录/退出不会改变另一站的会话。用户状态与权限仍读取共享users，不迁移、不重建用户ID。普通注册只能写10001权限。

## 软件下载配置

后台可配置系统、客户端、架构、按钮名称、版本、URL、显示状态、排序。每个系统/客户端/架构一条，支持同教程多个架构按钮。配置和管理审计同事务，权限在事务内复核。

Windows 支持 EXE、MSI、MSIX，以及包含 Windows 安装程序的 ZIP 直链。下载 ZIP 后先解压，再运行安装程序。

| 系统 | 允许的安装入口 |
| --- | --- |
| Windows | .exe、.msi、.msix |
| macOS | .dmg、.pkg |
| Android | .apk |
| Ubuntu | .deb、.AppImage |
| iOS/iPadOS | https://apps.apple.com/ 下的具体应用详情，设备通过App Store安装 |

可填写自有下载域名，也可填官方成品安装包地址。不得填写源码ZIP、源码tar.gz、GitHub项目首页或Releases列表。服务端校验系统和文件类型，不代理抓取远程文件；点击安装包按钮由浏览器直接请求对应文件。自有文件服务请返回正确文件内容、类型及下载响应头；不要将看似.exe的地址重定向到介绍页。

教程的下载区域始终存在。无配置时显示“待管理员配置”；PPTP是协议、Apple ID是账户，不存在独立安装包。Cisco桌面/安卓安装包通常需要有权分发的企业安装包，未擅自填第三方镜像。iOS的Karing、sing-box MT、Cisco使用商店入口，地区和设备限制由商店决定。下载按钮并不表示本站提供了对应协议网关；现有AnyConnect/PPTP/sing-box教程的兼容性说明保留。

009已按官方发布资产元数据核对：Clash Verge Rev 2.6.0（Windows x64/ARM64、Mac Apple/Intel、Ubuntu x64/ARM64），Hiddify 5.9.15（Windows x64、Mac、Ubuntu x64/ARM64、Android通用），Clash Meta Android 2.11.38通用APK，mihomo 1.19.35 Ubuntu x64 DEB，及3个iOS商店入口。为避免更新导致文件名失效，安装包采用固定版本URL，可随时在后台更新。

核对来源：[Clash Verge官方发布](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/v2.6.0)、[Hiddify官方发布](https://github.com/hiddify/hiddify-app/releases/tag/v5.9.15)、[Clash Meta Android官方发布](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/tag/v2.11.38)、[mihomo官方发布](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)、[Karing官方下载说明](https://karing.app/en/download)、[sing-box Apple项目](https://github.com/SagerNet/sing-box-for-apple)、[Cisco iOS商店](https://apps.apple.com/us/app/cisco-secure-client/id1135064690)。

## 独立后台与业务边界

VPN自有 `/admin` 负责套餐、每金额微信/支付宝收款码、现金订单实际到账核验、试用开关、节点、下载配置及审计；用户端包含本站注册登录/退出、个人中心、订单收银台、订阅地址生成/轮换、7天试用、共享积分只读查询和邀请账簿。均使用VPN自己的API和业务代码，没有导入商城源码或调用商城业务接口。

仍然共享的是数据库中的users身份（含现有权限/状态）与只读积分，不是运行商城功能模块。现金订单、权益、节点、会话、验证码、下载、审计均在vpn_表中。VPN不初始化、充值、扣减商城积分，不把历史积分订单换成金额。没有新增金额钱包。实际付款仍为人工核验，不是自动支付回调。

实际代理服务器需要运营方提供；当前生成Clash订阅，节点仍支持既有HTTP/SOCKS5配置。声明的设备数不是已经实现的并发限制；流量依赖真实计量上报。AnyConnect/PPTP网关、原生sing-box订阅、自动支付、提现结算不在本次实现范围，不能仅靠下载按钮启用。

## 新表说明

008中每张表及每个字段均带中文COMMENT，完整定义以SQL为准。

| 表 | 用途 |
| --- | --- |
| vpn_client_downloads | 对应系统/客户端/架构的安装包地址、文案、版本、启停与排序 |
| vpn_login_codes | 本站短信摘要、浏览器摘要、发送任务、有效期、错误次数与投递状态 |
| vpn_auth_limits | 手机号、浏览器、全站短信发送的持久化窗口与次数 |

过期认证数据可由运维定时清理，清理时应与应用一样使用UTC。保留至少一天再删除验证码，避免移除正在生效的60秒间隔记录：

```sql
DELETE FROM vpn_login_codes WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY;
DELETE FROM vpn_auth_limits WHERE window_start < UTC_TIMESTAMP(3) - INTERVAL 1 DAY;
DELETE FROM vpn_sessions WHERE expires_at < UTC_TIMESTAMP(3) - INTERVAL 1 DAY;
```

本地随机码采用独立的HMAC用途标识，生产验证流程不接受本地码；同样保留5分钟有效期、浏览器绑定、错误次数限制和成功后一次性消费。关闭弹窗或切换手机号会取消前端请求，避免迟到结果覆盖当前表单。详见[验证码对照说明](SMS_REFERENCE.md)。本次无需新增SQL。
