import Link from "next/link";
import { TutorialDownloads } from './tutorial-downloads';
import { tutorialClients, tutorialHref, type TutorialClientId, type TutorialPlatform } from "@/lib/tutorials";

type GuideStep = { title: string; text: string };
type Guide = { title: string; intro: string; note?: string; status: string; steps: GuideStep[]; sources: { label: string; href: string }[] };

const releases = {
  clash: "https://github.com/clash-verge-rev/clash-verge-rev/releases",
  androidClash: "https://github.com/MetaCubeX/ClashMetaForAndroid/releases",
  hiddify: "https://github.com/hiddify/hiddify-app/releases",
  hiddifyInstall: "https://hiddify.com/app/How-to-install-Hiddify-app/",
  hiddifyGuide: "https://hiddify.com/app/How-to-use-Hiddify-app/",
};
const subscriptionStep = { title: "获取专属订阅地址", text: "登录畅游 VPN 个人中心，确认套餐已经开通，再生成并复制完整的订阅地址。" };

function guideFor(platform: TutorialPlatform, client: TutorialClientId): Guide {
  const mobile = platform.id === "android" || platform.id === "ios";
  if (client === "clash") {
    const android = platform.id === "android";
    const install = android ? "点击上方对应架构的 APK 下载按钮，按系统提示安装并打开。" : platform.id === "macos" ? "点击上方对应芯片的 DMG 下载按钮：Apple 芯片对应 aarch64，Intel 芯片对应 x64。打开安装包，将客户端放入应用程序。" : platform.id === "ubuntu" ? "点击上方适合处理器架构的 DEB 下载按钮，使用 Ubuntu 的软件安装器安装；依赖要求以发布页为准。" : "点击上方 Windows 安装包下载按钮，核对 x64 或 ARM64 架构，按安装向导完成安装。";
    return {
      title: android ? "Clash Meta for Android" : "Clash Verge Rev", intro: "使用 Clash 格式订阅管理通道，更新配置后即可查看套餐提供的节点。", status: "Clash 订阅",
      steps: [{ title: "下载并安装客户端", text: install }, subscriptionStep,
        { title: "导入订阅", text: android ? "打开客户端的配置页面，新建 URL 配置，粘贴订阅地址并保存。更新配置后将其设为当前配置。" : "进入客户端的订阅页面，将订阅地址粘贴到输入框并导入，下载完成后选中这份配置。" },
        { title: "连接并切换通道", text: android ? "启动连接，按 Android 系统提示授权 VPN；在代理页面选择套餐中的可用通道。停止使用时关闭连接。" : "开启客户端的系统代理，在代理页面选择 AutoSelect 分组中的可用通道。需要切换时重新选择节点；停止使用时关闭系统代理。" }],
      sources: [{ label: "官方发布记录", href: android ? releases.androidClash : releases.clash }, { label: "项目说明", href: android ? "https://github.com/MetaCubeX/ClashMetaForAndroid" : "https://github.com/clash-verge-rev/clash-verge-rev" }],
    };
  }
  if (client === "hiddify") {
    const install = platform.id === "macos" ? "点击上方 macOS 安装包下载按钮，按 Apple 芯片或 Intel 芯片下载并安装。" : platform.id === "ubuntu" ? "点击上方 Ubuntu 对应的 DEB 下载按钮，核对 x64 或 ARM64 架构后安装并打开。" : mobile ? "点击上方 Android APK 下载按钮，选择适合手机的版本并按系统提示安装。" : "点击上方 Windows 下载按钮，核对设备架构并完成安装。";
    return {
      title: "Hiddify", intro: "通过订阅地址添加配置，在客户端内选择通道和建立连接。", status: "Clash 订阅",
      steps: [{ title: "安装并打开 Hiddify", text: install }, subscriptionStep,
        { title: "添加订阅配置", text: "点击首页的“＋”，从剪贴板添加订阅；也可选择手动添加，将完整地址粘贴到 URL 中，保存后选中配置。" },
        { title: "连接与切换", text: mobile ? "点击连接按钮，按系统提示授权 VPN。进入代理列表切换可用通道，订阅变化后更新配置。" : "在客户端选择系统代理模式并连接，在代理列表选择可用通道。若使用 VPN 模式，按官方桌面指南完成所需服务配置。" }],
      sources: [{ label: "官方安装指南", href: releases.hiddifyInstall }, { label: "官方使用说明", href: releases.hiddifyGuide }, { label: "官方发布记录", href: releases.hiddify }],
    };
  }
  if (client === "karing") return {
    title: "Karing", intro: "在 iPhone、iPad 上导入 Clash 订阅，使用同一份套餐配置。", status: "Clash 订阅",
    steps: [{ title: "下载 Karing", text: "从 Karing 官方下载页进入 App Store，使用自己的 Apple 账户获取应用。可用地区及系统版本以商店页面为准。" }, subscriptionStep,
      { title: "添加配置", text: "打开 Karing，进入添加配置页面，从剪贴板导入刚复制的订阅地址；也可手动粘贴 URL 并保存，等待配置更新。" },
      { title: "选择通道并连接", text: "在节点列表选择套餐中的可用通道，打开连接开关，按 iOS / iPadOS 的系统提示允许添加 VPN 配置。" }],
    sources: [{ label: "官方下载", href: "https://karing.app/download" }, { label: "官方使用教程", href: "https://karing.app/quickstart" }],
  };
  if (client === "anyconnect") return {
    title: "AnyConnect", intro: "AnyConnect 现归入 Cisco Secure Client，需要服务方提供专用 VPN 网关。", status: "需要专用网关",
    note: "当前套餐提供 Clash 格式订阅，未提供 AnyConnect 网关。请使用本系统的 Clash、Hiddify 或 Karing 教程；Clash 订阅地址不能直接作为 AnyConnect 服务器地址。",
    steps: [{ title: "先确认服务类型", text: "只有另行获得 AnyConnect 网关、认证方式和账号的用户，才能按对应服务方的说明建立连接。" },
      { title: "获取对应客户端", text: "在 " + platform.name + " 设备上，通过 Cisco 官方入口或网关管理员提供的渠道安装兼容版本。" },
      { title: "添加网关并认证", text: "在客户端中新建连接，填写管理员提供的网关地址，按照该网关要求完成认证。畅游 VPN 账号和订阅 URL 不能替代网关凭据。" }],
    sources: [{ label: "Cisco 官方说明", href: "https://www.cisco.com/site/us/en/products/security/secure-client/index.html" }],
  };
  if (client === "pptp") return {
    title: "PPTP", intro: "PPTP 是独立的 VPN 连接协议，需要服务器地址、账号及协议配置。", status: "本站未提供此协议",
    note: "当前套餐没有 PPTP 服务器与登录凭据，Clash 订阅也不能用于 PPTP 连接。请从左侧选择本系统可使用的订阅客户端教程。",
    steps: [{ title: "区分订阅与 VPN 服务器", text: "个人中心生成的是供兼容客户端读取的订阅地址，不是 PPTP 服务器地址。" },
      { title: "核对系统与服务支持", text: "如果你另有 PPTP 服务，请先向该服务方核实 " + platform.name + " 的兼容性、服务器和认证信息，并依据对应系统的官方说明配置。" },
      { title: "使用本站套餐", text: "在本系统的兼容客户端中导入 Clash 订阅，选择实际可用的通道连接，无需创建 PPTP 连接。" }],
    sources: [],
  };
  if (client === "sing-box") return {
    title: "SingBox / sing-box", intro: "原生 sing-box 客户端使用自己的配置格式，需要与客户端版本匹配的配置。", status: "需要原生配置",
    note: "当前套餐生成 Clash YAML 订阅，没有原生 sing-box JSON 订阅入口，不能将现有地址当作原生配置直接导入。iPhone / iPad 用户可使用 Karing 导入本站订阅。",
    steps: [{ title: "获取官方客户端", text: "从 sing-box 官方项目及 Apple 平台文档进入对应应用下载入口，核对设备和系统要求。" },
      { title: "准备兼容的配置", text: "若你另有原生 sing-box 配置，先核对配置格式和客户端版本；本站现有 Clash 订阅不适用于这一步。" },
      { title: "导入并启动", text: "按官方 Apple 平台说明添加本地或远程配置，选中配置后启动，并按系统提示允许 VPN。连接使用的是该配置所属服务方的节点。" }],
    sources: [{ label: "官方项目", href: "https://github.com/SagerNet/sing-box" }, { label: "Apple 平台官方文档", href: "https://sing-box.sagernet.org/clients/apple/" }],
  };
  if (client === "apple-id") return {
    title: "Apple ID / Apple 账户", intro: "Apple 账户用于从 App Store 获取客户端，与畅游 VPN 账号分别管理。", status: "客户端下载准备",
    steps: [{ title: "准备自己的 Apple 账户", text: "已有 Apple ID 可继续使用。没有账户时，按 Apple 官方说明在设备或网页上创建。" },
      { title: "在 App Store 登录", text: "打开 App Store，使用自己的 Apple 账户登录，搜索客户端；也可从 Karing 官方下载页进入商店。" },
      { title: "确认可用地区与兼容性", text: "应用是否提供下载，以你的 App Store 地区和设备页面为准；账户资料按 Apple 官方要求管理。" },
      { title: "回到客户端教程", text: "安装完成后，打开左侧 Karing 教程，在畅游 VPN 个人中心复制订阅地址，再导入连接。" }],
    sources: [{ label: "Apple 官方账户指南", href: "https://support.apple.com/108647" }, { label: "Karing 官方下载", href: "https://karing.app/download" }],
  };
  return {
    title: "MetaCubeX · mihomo / MetaCubeXD", intro: "Ubuntu 进阶用法：mihomo 是代理内核，MetaCubeXD 是管理面板，面板本身不会建立网络连接。", status: "Clash 配置 · 进阶",
    steps: [{ title: "安装 mihomo 内核", text: "从 MetaCubeX 官方项目获取适合 Ubuntu 处理器架构的 mihomo，按官方安装和服务文档准备运行环境。" }, subscriptionStep,
      { title: "加载配置与管理面板", text: "下载订阅中的 Clash YAML 配置，按官方文档作为内核配置加载。需要面板时，按文档配置仅供本机访问的控制接口及密钥，再让 MetaCubeXD 连接本机内核。" },
      { title: "选择通道并设置应用代理", text: "在面板中选择 AutoSelect 分组的可用通道。需要联网的应用应使用本机内核的代理地址和端口；仅打开面板不会自动设置系统代理。" }],
    sources: [{ label: "官方安装文档", href: "https://wiki.metacubex.one/startup/" }, { label: "官方面板说明", href: "https://wiki.metacubex.one/startup/web/" }, { label: "MetaCubeXD 项目", href: "https://github.com/MetaCubeX/metacubexd" }],
  };
}

export function TutorialClientMark({ client }: { client: TutorialClientId }) {
  if (client === "clash" || client === "hiddify") return <img className={client === "hiddify" ? "client-icon-hiddify" : ""} src={client === "clash" ? "/images/clash-verge.png" : "/images/hiddify.svg"} alt="" width="44" height="44" />;
  return <span className={"tutorial-client-mark mark-" + client} aria-hidden="true">{tutorialClients[client].mark}</span>;
}

export function ClientGuides({ platform, client }: { platform: TutorialPlatform; client?: TutorialClientId }) {
  if (!client) return <section id="clients" aria-labelledby="clients-title" className="docs-overview">
    <div className="docs-section-heading"><h2 id="clients-title">选择客户端教程</h2><p>选择下方客户端，查看该系统的下载、配置与连接方法。</p></div>
    <div className="tutorial-card-grid">{platform.clients.map(id => <Link className="tutorial-card" href={tutorialHref(platform.id, id)} id={id === "clash" ? "clash-verge" : id} key={id}>
      <TutorialClientMark client={id} /><div><h3>{tutorialClients[id].name}</h3><p>{tutorialClients[id].description}</p><span>查看教程 <span aria-hidden="true">→</span></span></div>
    </Link>)}</div>
    <p className="docs-overview-note">当前套餐使用 Clash 订阅。其他协议与格式的适用条件，在对应教程中单独说明。</p>
  </section>;

  const guide = guideFor(platform, client);
  const alternative = platform.id === "ios" ? "karing" : "clash";
  return <article className="tutorial-paper" id="clients" aria-labelledby="tutorial-title">
    <div className="tutorial-client-top"><div><div className="tutorial-client-heading"><TutorialClientMark client={client} /><div><span className="tutorial-status">{guide.status}</span><h2 id="tutorial-title">{guide.title}</h2></div></div><p className="tutorial-intro">{guide.intro}</p></div><TutorialDownloads key={platform.id + client} platform={platform.id} client={client}/></div>
    {guide.note && <div className="tutorial-compatibility"><strong>连接前请确认</strong><p>{guide.note}</p><Link href={tutorialHref(platform.id, alternative)}>查看{tutorialClients[alternative].name}教程 →</Link></div>}
    <ol className="tutorial-instructions">{guide.steps.map((step, index) => <li key={step.title}><span className="tutorial-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
    <div className="tutorial-actions"><Link className="btn btn-primary" href={client === "apple-id" ? tutorialHref("ios", "karing") : "/dashboard"}>{client === "apple-id" ? "查看 Karing 教程" : "前往个人中心"}<span aria-hidden="true">→</span></Link><Link className="btn btn-outline" href={tutorialHref(platform.id)}>返回{platform.name}教程</Link></div>
    {guide.sources.length > 0 && <div className="tutorial-sources"><strong>官方资源</strong>{guide.sources.map(source => <a href={source.href} target="_blank" rel="noopener noreferrer" key={source.href}>{source.label} ↗</a>)}</div>}
    <p className="tutorial-version-note">客户端界面可能随版本调整，按钮名称与安装要求以官方文档及实际界面为准。</p>
  </article>;
}
