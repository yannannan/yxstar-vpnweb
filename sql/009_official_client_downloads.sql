-- 2026-12-16：可选的官方安装包初始配置，先执行008。仅补缺失配置，不覆盖后台改过的地址或状态。
-- 核对来源见 docs/LOCAL_AUTH_DOWNLOADS.md；固定版本可由VPN后台替换为自有下载域名或新版本。
-- 不下载、不上传文件；只插入成品安装包URL及iOS官方商店入口，不包含源码地址。
-- Cisco桌面端需要企业授权，不提供未经授权的镜像；PPTP、Apple ID没有独立安装包。
SET NAMES utf8mb4;
INSERT IGNORE INTO vpn_client_downloads(platform,client,label,architecture,version,url,kind,enabled,sort_order) VALUES
('windows','clash','下载 Windows x64','x64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64-setup.exe','installer',1,0),
('windows','clash','下载 Windows ARM64','arm64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_arm64-setup.exe','installer',1,10),
('macos','clash','下载 Mac Apple 芯片','arm64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_aarch64.dmg','installer',1,10),
('macos','clash','下载 Mac Intel 芯片','x64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_x64.dmg','installer',1,0),
('ubuntu','clash','下载 Ubuntu x64','x64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_amd64.deb','installer',1,0),
('ubuntu','clash','下载 Ubuntu ARM64','arm64','2.6.0','https://github.com/clash-verge-rev/clash-verge-rev/releases/download/v2.6.0/Clash.Verge_2.6.0_arm64.deb','installer',1,10),
('windows','hiddify','下载 Windows x64','x64','5.9.15','https://github.com/hiddify/hiddify-app/releases/download/v5.9.15/Hiddify-Windows-Setup-x64.exe','installer',1,0),
('macos','hiddify','下载 Hiddify Mac','universal','5.9.15','https://github.com/hiddify/hiddify-app/releases/download/v5.9.15/Hiddify-MacOS.dmg','installer',1,0),
('ubuntu','hiddify','下载 Ubuntu x64','x64','5.9.15','https://github.com/hiddify/hiddify-app/releases/download/v5.9.15/Hiddify-Debian-x64.deb','installer',1,0),
('ubuntu','hiddify','下载 Ubuntu ARM64','arm64','5.9.15','https://github.com/hiddify/hiddify-app/releases/download/v5.9.15/Hiddify-Debian-arm64.deb','installer',1,10),
('android','hiddify','下载安卓 APK','universal','5.9.15','https://github.com/hiddify/hiddify-app/releases/download/v5.9.15/Hiddify-Android-universal.apk','installer',1,0),
('android','clash','下载安卓通用 APK','universal','2.11.38','https://github.com/MetaCubeX/ClashMetaForAndroid/releases/download/v2.11.38/cmfa-2.11.38-meta-universal-release.apk','installer',1,0),
('ubuntu','metacubex','下载 mihomo Ubuntu x64','x64','1.19.35','https://github.com/MetaCubeX/mihomo/releases/download/v1.19.35/mihomo-linux-amd64-v1.19.35.deb','installer',1,0),
('ios','karing','在 App Store 安装 Karing','appstore','','https://apps.apple.com/us/app/karing/id6472431552','store',1,0),
('ios','sing-box','在 App Store 安装 sing-box MT','appstore','','https://apps.apple.com/us/app/sing-box-mt/id6785326793','store',1,0),
('ios','anyconnect','在 App Store 安装 Cisco','appstore','','https://apps.apple.com/us/app/cisco-secure-client/id1135064690','store',1,0);
