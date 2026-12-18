# 使用教程补全与下载地址核对

## 图文教程配图维护

每个系统首页有客户端选择图。教程页的准备事项、每个操作步骤和排错区均有配图，点击可放大。Windows Clash 教程使用用户提供的 SmartScreen、Clash Verge 设置、订阅导入、代理分组实际截图；其余页面使用本站绘制的界面示意图。界面会随客户端版本调整。

调整示意图时，更新 `scripts/tutorial-figure-data.mjs`，在已有 Playwright 和 Chromium 的环境运行 `node --experimental-strip-types scripts/render-tutorial-figures.mjs`。Windows Clash 的实际截图映射保存在同一生成脚本内，脚本不会用自绘图覆盖。可用 `TUTORIAL_PLAYWRIGHT_MODULE` 指定 Playwright 模块路径，用 `TUTORIAL_CHROME_BIN` 指定浏览器可执行文件。页面构建时直接使用已提交的图像。

## 2026-12-18 参考流程复核

下面 21 项按 Devpn 对应教程参考安装、添加配置、启动、测速与排错，再按照畅游 VPN 的账号、订阅格式和节点分组重写。当前教程布局及后台下载入口可继续使用，本轮内容更新无需数据库迁移。

| 系统 | 对应参考页 |
| --- | --- |
| Windows | [Clash](https://devpn.github.io/docs/start/win/clash/)、[Hiddify](https://devpn.github.io/docs/start/win/hiddify/)、[AnyConnect](https://devpn.github.io/docs/start/win/ocnt/)、[PPTP](https://devpn.github.io/docs/start/win/pptp/) |
| macOS | [Clash](https://devpn.github.io/docs/start/mac/clash/)、[Hiddify](https://devpn.github.io/docs/start/mac/hiddify/)、[AnyConnect](https://devpn.github.io/docs/start/mac/ocnt/)、[PPTP](https://devpn.github.io/docs/start/mac/pptp/) |
| iOS / iPadOS | [Karing](https://devpn.github.io/docs/start/ios/karing/)、[SingBox](https://devpn.github.io/docs/start/ios/singbox/)、[AnyConnect](https://devpn.github.io/docs/start/ios/ocnt/)、[PPTP](https://devpn.github.io/docs/start/ios/pptp/)、[Apple ID](https://devpn.github.io/docs/start/ios/appleid/) |
| Android | [Clash](https://devpn.github.io/docs/start/android/clash/)、[Hiddify](https://devpn.github.io/docs/start/android/hiddify/)、[AnyConnect](https://devpn.github.io/docs/start/android/ocnt/)、[PPTP](https://devpn.github.io/docs/start/android/pptp/) |
| Ubuntu | [Clash](https://devpn.github.io/docs/start/ubuntu/clash/)、[Hiddify](https://devpn.github.io/docs/start/ubuntu/hiddify/)、[PPTP](https://devpn.github.io/docs/start/ubuntu/pptp/)、[MetaCubeX](https://devpn.github.io/docs/start/ubuntu/metacubex/) |

安装要求、账户地区和可选设置另外参考 [Clash Verge Rev 安装文档](https://www.clashverge.dev/install.html)、[Karing 快速入门](https://karing.app/en/quickstart)、[Apple 创建账户](https://support.apple.com/108647)及 [Apple 地区变更说明](https://support.apple.com/118283)。

## 2026-12-16 下载地址核对记录

核对日期：2026-12-16。当前数据库已有008涉及的表及009导入的16条下载记录；本次只读核对，没有执行业务库写入。

21个子教程均补充开始前准备、系统对应步骤、官方资源地址及常见问题。兼容客户端说明了安装、导入、选择通道、授权、更新、断开和多设备复用；协议或账户类菜单说明其实际适用条件，不宣称本站已经提供对应网关或配置。

## 下载配置状态

以下为本次核对时的数据库状态。地址和开关以后仍由VPN `/admin#client-downloads` 管理，教程文字不覆盖数据库配置。

| 系统 | 教程 | 现有下载入口 | 本次处理 |
| --- | --- | --- | --- |
| Windows | Clash | x64、ARM64 EXE | 核对官方发布资产；补充架构选择、系统代理、订阅更新 |
| Windows | Hiddify | x64 EXE | 核对官方发布资产；补充安装、系统代理/VPN模式 |
| Windows | AnyConnect | 未配置 | 按用户要求保留空白；补充Cisco官方资源与专用网关条件 |
| Windows | PPTP | 无独立安装包 | 补充Windows系统设置说明与微软文档 |
| macOS | Clash | Apple ARM64、Intel x64 DMG | 补充芯片识别、安装与连接 |
| macOS | Hiddify | DMG | 补充应用安装、授权与停止步骤 |
| macOS | AnyConnect | 未配置 | 按用户要求保留空白；后续可由后台添加授权安装包 |
| macOS | PPTP | 无独立安装包 | 说明系统兼容条件，推荐本站兼容客户端 |
| iOS/iPadOS | Karing | App Store | 核对Karing官方商店入口；补充添加配置与授权 |
| iOS/iPadOS | SingBox | sing-box MT App Store | 与官方v1.14.9 Apple文档中的应用ID核对；说明本站暂不提供原生JSON |
| iOS/iPadOS | AnyConnect | Cisco App Store | 说明需要独立网关和组织认证 |
| iOS/iPadOS | PPTP | 无独立安装包 | 说明协议与Clash订阅的区别 |
| iOS/iPadOS | Apple ID | 无独立安装包 | 补充Apple官方账户创建、管理与恢复地址 |
| Android | Clash | 通用APK | 核对官方发布资产；补充配置URL与VPN授权 |
| Android | Hiddify | 通用APK | 核对官方发布资产；补充导入、更新与客户端扫码分享 |
| Android | AnyConnect | 直链未配置 | 保留空白；官方资源中补Google Play渠道，不伪装成APK直链 |
| Android | PPTP | 无通用安装包 | 说明按具体系统和服务方核实协议支持 |
| Ubuntu | Clash | x64、ARM64 DEB | 补充架构检查及本地DEB安装示例 |
| Ubuntu | Hiddify | x64、ARM64 DEB | 补充安装、服务授权和代理模式 |
| Ubuntu | PPTP | 无通用安装包 | 补充系统VPN设置及Ubuntu官方文档 |
| Ubuntu | MetaCubeX | mihomo x64 DEB | 补充内核、配置检查、运行、本地代理与管理面板；010另补ARM64 |

## 需要执行的SQL

已有当前16条数据的数据库，只需在需要新增ARM64 mihomo下载时执行：

`sql/010_tutorial_download_completion.sql`

该文件只用INSERT IGNORE增加Ubuntu / MetaCubeX / ARM64一条已核对的成品DEB记录，不创建表，不改用户、积分、订单，不覆盖后台已有地址和关闭状态。本次未执行。原008/009无需重跑；其他尚无可靠地址的项目继续留空。

如果是另一套尚未升级的数据库，仍先按 `LOCAL_AUTH_DOWNLOADS.md` 执行前置迁移，再执行010。

## 地址核对方法与来源

已存在的13条GitHub成品安装包URL，与对应官方Release的资产列表逐项匹配；核对文件名与版本，未下载或执行二进制安装包。3条iOS地址核对官方安装文档或具体应用条目，不使用源码地址。商店地区、网络可达性与实际安装由设备环境决定，未以本次文档核对代替实机安装验收。

- [Clash Verge Rev 2.6.0官方资产](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/v2.6.0)、[安装说明](https://www.clashverge.dev/install.html)、[快速入门](https://www.clashverge.dev/guide/quickstart.html)
- [Hiddify 5.9.15官方资产](https://github.com/hiddify/hiddify-app/releases/tag/v5.9.15)、[安装](https://hiddify.com/app/How-to-install-Hiddify-app/)、[使用与扫码](https://hiddify.com/app/How-to-use-Hiddify-app/)
- [Clash Meta Android 2.11.38官方资产](https://github.com/MetaCubeX/ClashMetaForAndroid/releases/tag/v2.11.38)
- [Karing官方安装](https://karing.app/download)、[使用教程](https://karing.app/quickstart)
- [sing-box v1.14.9官方Apple文档](https://github.com/SagerNet/sing-box/blob/v1.14.9/docs/clients/apple/index.md)
- [Cisco iOS应用](https://apps.apple.com/us/app/cisco-secure-client/id1135064690)、[Android应用](https://play.google.com/store/apps/details?id=com.cisco.anyconnect.vpn.android.avf)、[软件下载中心](https://software.cisco.com/download/home)
- [Apple创建账户](https://support.apple.com/108647)、[账户管理](https://account.apple.com/)、[恢复账户](https://iforgot.apple.com/)
- [Windows系统VPN说明](https://support.microsoft.com/en-gb/windows/experience/connectivity-networking/connect-to-a-vpn-in-windows)、[Ubuntu系统VPN说明](https://help.ubuntu.com/stable/ubuntu-help/net-vpn-connect.html)
- [mihomo 1.19.35官方资产](https://github.com/MetaCubeX/mihomo/releases/tag/v1.19.35)、[安装文档](https://wiki.metacubex.one/startup/)、[面板](https://wiki.metacubex.one/startup/web/)、[控制接口](https://wiki.metacubex.one/en/config/general/)
