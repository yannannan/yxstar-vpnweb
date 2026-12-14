export const tutorialClients = {
  clash: { name: "Clash", description: "导入 Clash 订阅，选择通道并连接。", mark: "C" },
  hiddify: { name: "Hiddify", description: "从剪贴板添加订阅，连接多个终端。", mark: "H" },
  karing: { name: "Karing", description: "在 iPhone、iPad 上导入 Clash 订阅。", mark: "K" },
  "sing-box": { name: "SingBox", description: "了解原生配置格式与导入方法。", mark: "S" },
  anyconnect: { name: "AnyConnect", description: "了解专用 VPN 网关与连接条件。", mark: "A" },
  pptp: { name: "PPTP", description: "了解协议适用条件与本站服务范围。", mark: "P" },
  "apple-id": { name: "Apple ID", description: "使用自己的 Apple 账户下载客户端。", mark: "ID" },
  metacubex: { name: "MetaCubeX", description: "在 Ubuntu 使用 mihomo 与管理面板。", mark: "M" },
} as const;

export type TutorialClientId = keyof typeof tutorialClients;
export type TutorialPlatformId = "windows" | "macos" | "ios" | "android" | "ubuntu";
export type TutorialPlatform = { id: TutorialPlatformId; name: string; menu: string; intro: string; clients: readonly TutorialClientId[] };

export const tutorialPlatforms: readonly TutorialPlatform[] = [
  { id: "windows", name: "Windows", menu: "Windows教程", intro: "从下载安装到订阅导入，在 Windows 电脑上开始连接。", clients: ["clash", "hiddify", "anyconnect", "pptp"] },
  { id: "macos", name: "macOS", menu: "macOS教程", intro: "选择适合 Apple 芯片或 Intel 芯片的客户端，在 Mac 上导入订阅。", clients: ["clash", "hiddify", "anyconnect", "pptp"] },
  { id: "ios", name: "iOS / iPadOS", menu: "iOS/iPadOS", intro: "使用 iPhone 或 iPad 下载客户端，添加订阅并连接。", clients: ["karing", "sing-box", "anyconnect", "pptp", "apple-id"] },
  { id: "android", name: "Android", menu: "Android", intro: "为安卓手机选择客户端，完成订阅导入与 VPN 连接授权。", clients: ["clash", "hiddify", "anyconnect", "pptp"] },
  { id: "ubuntu", name: "Ubuntu", menu: "Ubuntu教程", intro: "选择桌面客户端，或使用 mihomo 内核配置 Ubuntu 的网络连接。", clients: ["clash", "hiddify", "pptp", "metacubex"] },
];

export function getTutorialSelection(platformValue?: string | string[], clientValue?: string | string[]) {
  const platform = tutorialPlatforms.find(item => item.id === platformValue) ?? tutorialPlatforms[0];
  const client = platform.clients.find(item => item === clientValue);
  return { platform, client };
}

export function tutorialHref(platform: TutorialPlatformId, client?: TutorialClientId) {
  return `/docs?platform=${platform}${client ? `&client=${client}#tutorial` : ""}`;
}
