# 宇星脉通VPN 深蓝连接流程验收

日期：2026-12-11。范围：仅首页五步连接区域，采用用户选定的第二张图。

## Visual evidence

- Source visual truth: `docs/design/connection-flow/reference.jpg`。
- 原始选定图：`C:/Users/Administrator/.codex/generated_images/01a259ed-067a-7f61-9712-349b64ba8ed9/exec-09a217bc-1a9d-499c-b22f-bb4d45ef4f76.png`。
- Implementation screenshot: `docs/design/connection-flow/desktop.jpg`。
- 同画布全景对照：`docs/design/connection-flow/comparison.jpg`，上方设计、下方浏览器实拍。
- 同比例局部对照：`docs/design/connection-flow/detail.jpg`，左侧设计、右侧实现，检查前两个节点、标题、正文与入口。
- 手机：`docs/design/connection-flow/mobile.jpg` 与 `mobile-bottom.jpg`。
- 首轮对照保留在 `comparison-initial.jpg` 与 `desktop-initial.jpg`。

## Viewport and state

桌面浏览器 viewport 1455×800 CSS px（含滚动条），页面可用宽1440px；流程区域截取1440×600，截图1倍像素密度。原始1942×809设计按比例归一为1440×600。

手机viewport工具设为390×844，浏览器实际导出的截图为375×812px，页面可用宽375px；`scrollWidth=clientWidth=375`，没有横向溢出。手机截图按原始输出保留，用于响应式检查，不与桌面图做像素比较。手机按阅读顺序改为竖向节点连线，保留相同色彩与文案。

路由：`http://localhost:3300/#connection-guide`，公开、未登录状态。浏览器为 Codex in-app browser。

## Comparison history

1. 首轮全景与局部对照发现 [P2] 节点和文字比参考图偏下约20px，标题左边距偏小。修复：步骤上方间距减少20px，标题左侧增加16px间距。
2. 相同桌面尺寸再次截图并合成 `comparison.jpg`、`detail.jpg`。节点、编号、正文与操作入口的垂直节奏已接近选定设计，五列对齐，文字清晰。
3. 手机实拍发现 [P2] 连接线穿过02–05编号。修复：手机编号增加深蓝衬底与层级；重新截图 `mobile.jpg`，编号与连线已分隔，图标和正文无重叠。

## Required fidelity surfaces

- Fonts and typography：沿用网站系统中文字体，不加载外网字体。标题44px，步骤22px，正文16px，入口17px；手机分别降至30/18/14/14px。字号层级、颜色和强调与参考相符，无截断。
- Spacing and layout rhythm：深蓝整块区域、五列连续流程、圆形节点、蓝绿连接线、上方编号及下方说明；移除旧版独立卡片、卡片顶线和底部分隔。标题与流程间距完成修正。
- Colors and tokens：深蓝底色、浅蓝正文、蓝色节点、青绿完成节点，保持选定图的色彩关系。全区使用一致的节点和文字样式。
- Image quality and assets：背景为内置 Image Gen 根据选定图生成的轨道装饰，压缩为约9KB WebP；图标来自 Tabler Icons outline，以本地SVG文件加载，许可及来源见 `public/ASSET_SOURCES.md`。文字和链接为真实界面元素。
- Copy and content：保留五个步骤及说明，入口使用选定图中的“下载客户端、查看套餐、个人中心、查看教程、开始连接”。

## Interactions and accessibility

- 在浏览器实际点击下载入口，进入 `/docs#clients`，显示下载说明与官方客户端入口。
- 在浏览器实际点击导入入口，进入 `/docs#connect`，显示导入 Clash 兼容客户端说明。将原先不匹配的 `#subscribe` 修正为 `#connect`。
- 核对全部五个真实链接：`/docs#clients`、`/plans`、`/dashboard`、`/docs#connect`、`/docs#connect`。
- 键盘Tab能从下载步骤进入购买套餐步骤，焦点可见；交互有hover/focus样式，减少动态效果设置下关闭过渡。
- 五个本地图标均加载成功，浏览器无error/warn日志。
- 手机流程上下两屏均检查，末尾完成节点正常，后续国家通道区块布局正常。

## Findings and follow-up polish

无未解决P0/P1/P2问题。

[P3] 浏览器系统字体与生成图存在字形、字重及抗锯齿细微差别；图标使用统一开源图标库，描边形状存在细微差别；连续连线的轮廓与生成图的融合高光略有不同。均不影响已选方向、内容及使用。

## Implementation checklist

- [x] 采用选定深蓝设计并保留真实可点击入口。
- [x] 同尺寸全景、局部比较，修复P2后复拍。
- [x] 手机375px可用宽度无溢出，编号与线条分隔。
- [x] 背景及图标本地加载，服务端组件不新增客户端脚本。
- [x] 不修改共享账户、积分、试用领取规则及数据库。

## Code verification

26项本地测试、TypeScript检查与生产构建通过。临时生产进程验证首页、轨道背景及6个图标资源均返回200；验证后已关闭临时进程，保留用户原有3300开发服务。

final result: passed
