# 本地展示资源来源

- `images/tutorials/`：教程配图。Windows Clash 页面中的 SmartScreen、系统代理、订阅导入和代理分组图片，是本项目收到的用户参考截图裁切后用于对应步骤；其余教程图为畅游 VPN 自绘的界面示意图，不含真实账号、订阅地址或网关资料。参考页面记录在 `docs/TUTORIAL_AUDIT_20261216.md`。
- `images/clash-verge.png`：Clash Verge Rev 项目客户端图标，未修改。
  来源：https://github.com/clash-verge-rev/clash-verge-rev/blob/dev/src-tauri/icons/icon.png
  上游许可证：GPL-3.0，副本见 `images/clash-verge-LICENSE`。此图标用于介绍兼容客户端，项目品牌为畅游VPN。
- `flags/*.svg`：lipis/flag-icons 的 4:3 国家旗帜，未修改。
  来源：https://github.com/lipis/flag-icons/tree/main/flags/4x3
  许可证：MIT，版权与完整许可见 `flags/LICENSE`。
- 终端连接示意图使用本站 React / SVG / CSS 绘制。

所有图片随项目部署，页面运行时无需访问上述来源。

## 深蓝连接流程

- `icons/connection/*.svg`：Tabler Icons outline 图标，仅调整描边为浅色以适配深色背景；MIT 许可证见同目录 LICENSE。
  来源：https://github.com/tabler/tabler-icons/tree/main/icons/outline
- `images/connection-orbits.webp`：根据用户选择的第二张设计图，使用内置 Image Gen 生成的深蓝轨道装饰背景；页面标题、步骤、图标和操作入口均为独立界面元素。
  生成提示：1440×600 深蓝网页背景，保留细蓝轨道弧线及少量星点，移除所有文字、数字、图标、按钮和水平主连线。

## Hiddify 客户端标识

- `images/hiddify.svg`：Hiddify 官方应用仓库的64×64蓝色图标，未修改，仅用于识别客户端及链接教程。
  来源：https://github.com/hiddify/hiddify-app/blob/main/assets/images/logo.svg
  上游许可全文：`images/hiddify-LICENSE`（Hiddify Extended GNU GPL v3，含上游附加条款）。
  原项目：https://github.com/hiddify/hiddify-app
- Hiddify 使用步骤依据：https://hiddify.com/app/How-to-use-Hiddify-app/
- 网站品牌为畅游VPN；Hiddify 与 Clash Verge 为独立客户端。
