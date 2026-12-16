-- 2026-12-16：教程下载补全。008/009已执行的库只需执行本文件，不必重跑旧文件。
-- 仅添加缺失的 Ubuntu ARM64 mihomo 成品安装包，不建表、不改用户、积分或订单。
-- 已存在的同系统/客户端/架构配置（包括关闭状态、自有地址）不会被覆盖。
-- Windows/macOS AnyConnect 等未取得可靠安装包的项目保持未配置，由VPN后台后续添加。
SET NAMES utf8mb4;
INSERT IGNORE INTO vpn_client_downloads(platform,client,label,architecture,version,url,kind,enabled,sort_order) VALUES
('ubuntu','metacubex','下载 mihomo Ubuntu ARM64','arm64','1.19.35','https://github.com/MetaCubeX/mihomo/releases/download/v1.19.35/mihomo-linux-arm64-v1.19.35.deb','installer',1,10);
