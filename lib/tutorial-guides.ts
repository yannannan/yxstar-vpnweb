import type { TutorialClientId, TutorialPlatform, TutorialPlatformId } from './tutorials';

export type GuideStep = {
  title: string;
  text: string;
  code?: string;
  link?: { label: string; href: string };
};
type GuideFaq = { question: string; answer: string };
export type TutorialGuide = {
  title: string;
  intro: string;
  note?: string;
  status: string;
  prerequisites: string[];
  steps: GuideStep[];
  faqs: GuideFaq[];
  sources: { label: string; href: string }[];
};

const subscription: GuideStep = {
  title: '复制个人中心的订阅地址',
  text: '登录畅游 VPN，在个人中心确认套餐已生效。首次点击「生成订阅链接」后立即复制完整地址，页面刷新后无法再看到原链接。多台设备使用同一个已保存地址；重新生成会废止旧地址，需要在所有设备里替换。请把地址当作个人凭据保存。',
  link: { label: '前往个人中心获取订阅', href: '/dashboard' },
};
const requirements = [
  '畅游 VPN 套餐已经生效，并且还有可用流量。',
  '设备可以访问畅游 VPN 站点，订阅中有已启用的通道。',
];
const commonFaqs: GuideFaq[] = [
  {
    question: '订阅下载失败、没有通道怎么办？',
    answer: '检查粘贴的是个人中心生成的完整链接，并确认套餐有效期和流量。如果提示 No provisioned node available，请联系管理员核对可用线路。如果电脑能访问而手机不能，确认链接使用的是手机也能访问的站点地址。localhost 和 127.0.0.1 在手机上指向手机自己。',
  },
  {
    question: '换设备时要重新生成订阅吗？',
    answer: '在新设备导入同一份已保存的地址即可。日常更新节点用客户端内的刷新或更新按钮。仅在原地址遗失或泄露等需要作废时重新生成，并在所有设备替换旧地址。',
  },
];

const clashInstall = 'https://www.clashverge.dev/install.html';
const clashDocs = 'https://www.clashverge.dev/guide/quickstart.html';
const hiddifyInstall = 'https://hiddify.com/app/How-to-install-Hiddify-app/';
const hiddifyUsage = 'https://hiddify.com/app/How-to-use-Hiddify-app/';
const ciscoOverview = 'https://www.cisco.com/site/us/en/products/security/secure-client/index.html';
export const ciscoDownloads = 'https://software.cisco.com/download/home';
export const ciscoAndroid = 'https://play.google.com/store/apps/details?id=com.cisco.anyconnect.vpn.android.avf';

type ClashPlatform = Extract<TutorialPlatformId, 'windows' | 'macos' | 'ubuntu' | 'android'>;
const clashInstallation: Record<ClashPlatform, GuideStep> = {
  windows: {
    title: '核对 Windows 架构并安装',
    text: '打开「设置 → 系统 → 系统信息」查看系统类型：x64 设备选 x64 版，ARM 设备选 ARM64。用本页配置的 Clash Verge Rev 下载按钮取得安装包并运行安装向导。若 SmartScreen 拦截，先确认安装包来自官方发布地址并核对版本，再点「更多信息」查看发布者；只有来源和文件都确认无误时才选「仍要运行」，否则选「不运行」。',
  },
  macos: {
    title: '按 Mac 芯片下载并安装',
    text: '打开苹果菜单「关于本机」查看芯片。Apple 芯片用 ARM64 包，Intel 芯片用 x64 包。打开下载的 DMG，将 Clash Verge 拖到「应用程序」，再从该目录启动。若 macOS 拦截安装，请先对照官方安装说明核对来源和系统要求。',
  },
  ubuntu: {
    title: '确认 Ubuntu 架构并安装 DEB',
    text: '终端输出 amd64 对应 x64，arm64 对应 ARM64。下载对应的 DEB，在安装包所在目录打开终端，用实际文件名替换下面的示例名称。安装完成后从应用菜单打开 Clash Verge。',
    code: 'dpkg --print-architecture\nsudo apt install ./实际下载的Clash.Verge文件名.deb',
  },
  android: {
    title: '下载并安装安卓 Clash',
    text: '用上方按钮取得 Clash Meta for Android 的 APK；如果跳到下载页，选择与设备匹配的安装包。打开文件按 Android 提示安装。若文件名与官方发布的 APK 不一致，先核对下载来源与实际文件类型，再重新下载。',
  },
};
const clashPlatformFaqs: Record<ClashPlatform, GuideFaq> = {
  windows: {
    question: 'Win7 能运行吗？Windows 上应用界面空白怎么处理？',
    answer: '新版 Clash Verge Rev 已停止支持 Windows 7。请在官方支持的 Windows 版本使用对应 x64 或 ARM64 软件。支持的系统上仍打不开界面时，按官方安装页核对 WebView2 运行环境或选用官方提供的内置运行环境版本。',
  },
  macos: {
    question: '安装后无法运行或提示芯片不兼容？',
    answer: '用「关于本机」重新核对 Apple 芯片和 Intel 芯片，换用对应的安装包。需要 TUN 服务时，按客户端官方说明完成授权。初次使用可先测试普通系统代理。',
  },
  ubuntu: {
    question: '安装时提示 WebKit、GTK 或其他依赖不满足？',
    answer: '先核对 Ubuntu 版本和软件包架构，再查看官方安装说明与该版本的发行说明。使用适配当前发行版的安装包，让 apt 处理依赖。图形版暂时无法运行时，可尝试本页左侧的 Hiddify 或 mihomo 教程。',
  },
  android: {
    question: '启动后系统仍显示未连接？',
    answer: '确认选中了刚刚保存的配置，且 Android 系统已授权这款应用建立 VPN。先暂停其他 VPN；若仅个别 App 不通，再核对客户端的分应用规则。',
  },
};

function clashGuide(os: ClashPlatform): TutorialGuide {
  const android = os === 'android';
  const steps: GuideStep[] = android
    ? [
        {
          title: '从 URL 新建并保存配置',
          text: '在应用首页打开「配置」，点右上角加号，选择从 URL 新建。填一个便于辨认的名称，粘贴完整订阅地址。若页面提供以分钟计的自动更新，可设置 1440 表示每 24 小时刷新一次。保存后等配置下载完成，再点选这一份配置。',
        },
        {
          title: '启动服务并授予 VPN 权限',
          text: '返回应用首页，点启动服务。第一次启动时，Android 会询问是否允许建立 VPN，请确认请求来自刚安装的客户端后授权。检查首页从停止变为运行状态。',
        },
        {
          title: '进入代理列表并选择通道',
          text: '点开「代理」，在 AutoSelect 分组里查看本次订阅给出的节点。支持测速时先测延迟，选一个可用通道。再打开浏览器验证访问，单个通道无响应时可换一个重试。',
        },
        {
          title: '更新配置和断开连接',
          text: '在配置列表刷新已选配置，确认更新时间与节点列表正常；仅刷新时不必从网站重新生成地址。结束使用时从首页停止服务，确认系统 VPN 标识已消失。',
        },
      ]
    : [
        {
          title: '确认系统代理与 TUN 的用法',
          text: '在 Clash Verge 的「设置」找到系统代理和虚拟网卡（TUN）选项。先按普通系统代理使用浏览器。需要处理不读取系统代理的应用时，再参考官方说明启用 TUN 和相应系统权限。导入配置前可保持代理关闭。',
        },
        {
          title: '添加订阅并选中配置',
          text: '打开「订阅」页，有些版本将它称为「配置」。将完整地址粘贴进顶部输入框，点击导入。出现新配置卡片并显示更新成功后，点击卡片使它成为当前配置。',
        },
        {
          title: '在代理分组选择节点',
          text: '进入「代理」，展开本站订阅生成的 AutoSelect 分组。使用延迟测试找出能响应的节点并选中。若显示其他分组，先核对当前配置是否是刚从畅游 VPN 导入的那一份。',
        },
        {
          title: '开启系统代理并验证连接',
          text: '回到设置打开系统代理，再用浏览器打开平时能访问的网页检查连接。如果目标应用仍不通，先看该应用是否读取系统代理。使用 TUN 时按客户端提示安装对应服务，并避免与另一款 VPN 同时接管流量。',
        },
        {
          title: '刷新订阅与还原网络',
          text: '节点变更后，在订阅卡片上执行更新，再到 AutoSelect 确认所选通道仍然可用。停止使用时关闭系统代理和已开的 TUN，再退出应用，随后确认普通网络可以访问。',
        },
      ];
  return {
    title: android ? 'Clash Meta for Android' : 'Clash Verge Rev',
    intro: '按本机系统安装 Clash 客户端，导入畅游 VPN 订阅后连接套餐内的通道。',
    status: '支持本站 Clash 订阅',
    prerequisites: requirements,
    steps: os === 'windows'
      ? [clashInstallation[os], ...steps.filter((_, index) => index === 0 || index === 2)]
      : [clashInstallation[os], subscription, ...steps],
    faqs: [clashPlatformFaqs[os], ...commonFaqs],
    sources: android
      ? [{ label: 'Clash Meta for Android 官方安装渠道', href: 'https://github.com/MetaCubeX/ClashMetaForAndroid' }]
      : [{ label: 'Clash Verge Rev 安装与系统要求', href: clashInstall }, { label: 'Clash Verge Rev 快速入门', href: clashDocs }],
  };
}

const hiddifyInstallation: Record<ClashPlatform, GuideStep> = {
  windows: {
    title: '安装 Hiddify Windows 版',
    text: '通过本页选择适合 Windows 架构的程序，按安装向导操作，再从开始菜单打开 Hiddify。若上方只提供 x64，其他架构可对照官方安装页确认可用的包。',
  },
  macos: {
    title: '安装 Hiddify Mac 版',
    text: '从本页打开适用于设备芯片的 DMG，按安装窗口提示将 Hiddify 放入「应用程序」，然后从该目录启动。系统提示不兼容时，先对照软件来源、芯片和系统版本。',
  },
  ubuntu: {
    title: '在 Ubuntu 安装 Hiddify',
    text: '用系统架构选择 x64 或 ARM64 的 DEB，在下载目录用 apt 安装本地包，或通过软件安装器打开。命令中的文件名替换为实际下载名称。',
    code: 'dpkg --print-architecture\nsudo apt install ./实际下载的Hiddify文件名.deb',
  },
  android: {
    title: '在 Android 安装 Hiddify',
    text: '从本页获取安卓版，可按官方安装指引使用 APK 或对应商店。如果使用 APK，打开确认来自官方发布的文件，并依照系统提示完成安装后打开应用。',
  },
};

function hiddifyGuide(os: ClashPlatform): TutorialGuide {
  const android = os === 'android';
  return {
    title: 'Hiddify',
    intro: '从剪贴板添加订阅，选择配置并连接。连接后可在代理列表切换或测试通道。',
    status: '支持本站 Clash 订阅',
    prerequisites: requirements,
    steps: [
      hiddifyInstallation[os],
      subscription,
      {
        title: '从剪贴板添加配置',
        text: '在首页选择加号或「新配置」，再选从剪贴板添加。若没有剪贴板选项，可手动新建配置，在 URL 字段粘贴订阅地址。保存后等客户端拉取完成，检查配置名称并选中它。',
      },
      {
        title: '启动连接并检查系统授权',
        text: android
          ? '点首页连接按钮，第一次由 Android 弹出 VPN 建立请求。确认是 Hiddify 发起后允许。首页显示已连接时，可切到代理列表检查实际使用的通道。'
          : '点首页连接按钮。支持模式选择的版本，可在设置中先选系统代理进行浏览器测试。如果需要 VPN 或 TUN 模式，按客户端提示确认服务和系统权限。状态应由连接中切换为已连接。',
      },
      {
        title: '用代理列表测速和切换',
        text: '打开底部或侧栏的代理列表，有闪电图标的版本可用它进行延迟测试。等节点显示测试结果，再选一个可用通道。测速仅反映当前网络，实际能否访问仍需在目标应用中验证。',
      },
      {
        title: '刷新订阅、分享和断开',
        text: '节点更新时在当前配置卡片上点更新，并确认仍选中该配置。切换设备可再次导入同一地址；若版本支持扫码分享，请只给自己的设备扫码。使用完关闭连接，桌面端同时关闭已经开启的代理。',
      },
    ],
    faqs: [
      ...commonFaqs,
      {
        question: '已连接但应用还是没有网络？',
        answer: android
          ? '先检查系统 VPN 授权和当前配置，换一个可用通道。如果你的版本在设置中提供 TUN 实现，可按官方说明试用另一种实现，例如 gVisor，再断开重连。若情况变差，恢复原选项。'
          : '先验证当前通道和配置的更新结果。若浏览器能用、特定应用不通，检查它的代理设置，或按官方说明尝试相应连接模式。其他 VPN 或代理程序可能接管了同一个系统设置。',
      },
    ],
    sources: [{ label: 'Hiddify 官方安装指南', href: hiddifyInstall }, { label: 'Hiddify 官方导入与连接指南', href: hiddifyUsage }],
  };
}

const karingGuide: TutorialGuide = {
  title: 'Karing',
  intro: '在 iPhone 或 iPad 安装 Karing，完成首次引导后，导入与电脑共用的订阅。',
  status: '支持本站 Clash 订阅',
  prerequisites: [...requirements, '使用自己的 Apple 账户，商店中可以获取 Karing。'],
  steps: [
    {
      title: '在 App Store 获取 Karing',
      text: '从本页打开 Karing 的商店入口，核对应用名称和开发者后获取应用。若商店提示地区或设备不适用，可按 Apple 账户教程检查自己的商店设置。',
      link: { label: '查看 Apple 账户教程', href: '/docs?platform=ios&client=apple-id#tutorial' },
    },
    {
      title: '完成首次启动引导',
      text: '打开 Karing，按首次启动页面完成语言、地区等选项。一般先沿用默认网络设置，进入首页后再添加你自己的配置。',
    },
    subscription,
    {
      title: '添加订阅配置',
      text: '打开左上角设置，进入「添加配置」。选择添加配置链接并粘贴订阅地址，也可按页面提示从剪贴板导入。点击右上角添加，确认配置出现在「我的配置」中，并处于启用状态。',
    },
    {
      title: '连接并允许系统添加 VPN',
      text: '回到首页，打开连接开关。第一次连接会出现 iOS 的 VPN 配置授权请求；确认应用名称后允许，并按设备的验证提示完成授权。连上后查看首页的状态。',
    },
    {
      title: '在服务器列表测速和切换',
      text: '点首页底部的服务器名称，打开选择服务器列表。如果当前版本提供延迟检测，可先测试再选一个能正常响应的通道。切换后用浏览器验证连接，不必为了切节点重新导入订阅。',
    },
    {
      title: '更新配置或停止连接',
      text: '在「我的配置」更新刚添加的一项，确认节点列表变化。需要排查 DNS 时，先了解官方 DNS 设置说明再按实际问题调整；平时可以保留默认值。结束时关闭首页连接开关。',
    },
  ],
  faqs: [
    ...commonFaqs,
    { question: '连接上了，但部分域名解析异常？', answer: '先核对所选节点和分流规则。若服务说明建议使用 FakeIP，可在当前版本的 DNS 设置中查看此项，修改后重连测试。记录原设置，遇到内网域名或应用异常时恢复。' },
  ],
  sources: [
    { label: 'Karing 官方快速使用教程', href: 'https://karing.app/quickstart' },
    { label: 'Karing 官方安装说明', href: 'https://karing.app/download' },
    { label: 'Karing DNS 与 FakeIP 说明', href: 'https://karing.app/en/app-manual/dns' },
  ],
};

type AnyConnectPlatform = Exclude<TutorialPlatformId, 'ubuntu'>;
const anyConnectInstallation: Record<AnyConnectPlatform, string> = {
  windows: '使用组织提供的授权安装包或 Cisco 下载中心。若取得的是 ZIP 预部署包，先解压，再运行对应 VPN 安装程序。完成后在开始菜单打开 Cisco Secure Client 或旧版 AnyConnect。',
  macos: '使用网关管理员指定的 Mac 安装包。打开 DMG 或 PKG 按向导安装；出现组件选择时，先选择单位要求的 VPN 模块。安装后在「应用程序」中打开 Cisco Secure Client。',
  ios: '通过本页商店入口安装 Cisco Secure Client。启动应用并进入连接列表。若单位已通过设备管理推送配置，可先核对现有连接名称。',
  android: '在 Google Play 获取 Cisco Secure Client，或按单位要求使用有权分发的 APK。安装后打开应用，按客户端提示完成首次引导，再到连接列表查看已有配置。',
};

function anyConnectGuide(os: AnyConnectPlatform): TutorialGuide {
  const mobile = os === 'ios' || os === 'android';
  return {
    title: 'Cisco Secure Client · AnyConnect',
    intro: '按组织提供的网关地址建立连接，再完成该网关要求的认证。',
    status: '需要专用网关',
    note: '畅游 VPN 当前提供 Clash 订阅，没有 AnyConnect 网关。本站订阅 URL 和登录账号不能用于 AnyConnect。使用本站套餐请选 Clash、Hiddify，或 iOS 上的 Karing。',
    prerequisites: [
      '已获授权使用某个 Cisco VPN 网关，手上有管理员提供的主机地址或连接配置。',
      '已准备该网关要求的组织账号、二次验证、连接组或证书。',
    ],
    steps: [
      { title: '安装本机版本', text: anyConnectInstallation[os] },
      {
        title: mobile ? '在连接列表添加一条记录' : '打开 VPN 模块并选择连接',
        text: mobile
          ? '在「连接」中点新增，用说明字段给连接取名，服务器地址按网关管理员提供的内容填写。保存后，在连接列表选中这条记录。'
          : '打开 Cisco Secure Client 的 VPN 模块。若组织已预设配置，在列表中选指定网关；手工配置时，把管理员给你的主机名或 IP 填进服务器栏。',
      },
      {
        title: '核对地址并发起连接',
        text: '对照管理员给出的地址、端口及路径。只有管理员给出了非默认端口时才把端口一并填入，其他教程的示例端口不通用。检查无误后点击连接，选择组织指定的连接组。',
      },
      {
        title: '完成组织认证和 VPN 授权',
        text: mobile
          ? '输入该网关的账号密码或按其要求完成二次验证。系统询问是否添加 VPN 配置时，确认应用和连接名称正确后授权。如果出现证书异常，把错误交给管理员核对。'
          : '在网关认证窗口按要求输入组织账号、密码、一次性验证码或选取指定证书。若出现证书不受信任、主机名不匹配等错误，请核对网关并联系管理员。',
      },
      {
        title: '确认连接结果与断开',
        text: '客户端显示 Connected（已连接）后，测试管理员允许访问的资源。使用结束点击 Disconnect（断开），再查看客户端是否恢复为未连接状态。',
      },
    ],
    faqs: [
      { question: '为什么填入畅游 VPN 的订阅地址后连不上？', answer: 'AnyConnect 地址字段填写授权网关主机。本站订阅是 Clash 配置文件，个人中心的订阅链接和登录验证码无法替代组织的网关认证。' },
      { question: '服务器无法访问或总提示认证失败？', answer: '先按组织给的说明核对地址、端口、连接组与设备证书。地址正确仍失败时，请将客户端提示交给网关管理员。若本站下载区没有该系统安装包，也可向网关管理员获取授权版本。' },
    ],
    sources: [
      { label: 'Cisco 官方产品说明', href: ciscoOverview },
      { label: 'Cisco 官方下载中心', href: ciscoDownloads },
      ...(os === 'android' ? [{ label: 'Android 官方 Google Play 安装入口', href: ciscoAndroid }] : []),
    ],
  };
}

const pptpSettings: Record<TutorialPlatformId, string> = {
  windows: '进入「设置 → 网络和 Internet → VPN」，点击添加 VPN。在支持 PPTP 的设备上，提供商选择 Windows（内置），并在 VPN 类型列表找到 PPTP。',
  ubuntu: '打开「设置 → 网络 → VPN」并点击添加。在组织已安装适用的 NetworkManager 插件时，列表才会出现 PPTP。插件来源和版本按服务方说明处理。',
  android: '在系统设置中搜索 VPN。旧版系统通常可从 VPN 列表点加号，再查看类型是否有 PPTP。一些新版本和厂商系统没有这一项，不能按旧教程强行选其他协议。',
  macos: '在「系统设置」搜索 VPN 并检查新增连接类型。现代 macOS 已不再提供内置 PPTP。参考教程中的旧版网络界面与当前系统可能完全不同。',
  ios: '打开「设置 → 通用 → VPN 与设备管理 → VPN」。当前 iOS 和 iPadOS 没有内置 PPTP 类型，旧版教程中的 PPTP 标签不适用于这些设备。',
};

function pptpGuide(os: TutorialPlatformId): TutorialGuide {
  const apple = os === 'ios' || os === 'macos';
  return {
    title: 'PPTP · 系统 VPN 连接',
    intro: '了解系统 VPN 设置、服务方参数和旧协议的兼容范围。',
    status: '本站未提供此协议',
    note: '畅游 VPN 没有提供 PPTP 服务器或连接凭据。本站 Clash 订阅不能填进系统 PPTP 配置，建议使用本系统的兼容客户端。',
    prerequisites: [
      '已有其他服务方提供且可合法使用的 PPTP 网关和认证资料。',
      '设备的 VPN 类型明确包含 PPTP。PPTP 属于旧协议，使用前请向服务方核对兼容性和安全要求。',
    ],
    steps: [
      { title: '检查本机支持的 VPN 类型', text: pptpSettings[os] },
      {
        title: apple ? '索取当前系统支持的连接方式' : '填写服务方提供的连接参数',
        text: apple
          ? '当前系统找不到 PPTP 时，向你的网关服务方申请设备支持的协议或官方客户端，再按它的说明建立连接。本站订阅可通过相应的 Clash、Hiddify 或 Karing 教程使用。'
          : '系统确实支持 PPTP 时，填写连接名称、服务方网关地址、用户名和密码。高级选项中的认证、加密和 DNS 值以你的服务方资料为准。保存前逐项检查，避免把本站首页或订阅 URL 当作网关。',
      },
      {
        title: apple ? '按兼容客户端教程连接' : '连接、核对状态并断开',
        text: apple
          ? '从本页侧栏选择对应平台的兼容客户端。开通畅游 VPN 套餐后，从个人中心复制订阅，在客户端导入。连接授权由系统弹窗完成，最终状态在该客户端查看。'
          : '从系统 VPN 列表选中新建的连接并启动。系统显示已连接后检查服务方指定的资源。若地址或认证失败，可先对照服务方参数，结束时在同一列表断开。',
      },
    ],
    faqs: [
      { question: '为什么教程里没有通用的安装包？', answer: 'PPTP 需要系统或第三方客户端支持此协议，也需要独立的 PPTP 服务端。使用畅游 VPN 套餐时，可直接按侧栏的 Clash、Hiddify 或 Karing 教程导入订阅。' },
    ],
    sources: os === 'windows'
      ? [{ label: '微软 Windows VPN 配置说明', href: 'https://support.microsoft.com/en-gb/windows/experience/connectivity-networking/connect-to-a-vpn-in-windows' }]
      : os === 'ubuntu'
        ? [{ label: 'Ubuntu 官方网络 VPN 设置', href: 'https://help.ubuntu.com/stable/ubuntu-help/net-vpn-connect.html' }]
        : os === 'ios'
          ? [{ label: 'Karing 官方安装说明', href: 'https://karing.app/download' }]
          : [{ label: 'Hiddify 官方安装说明', href: hiddifyInstall }],
  };
}

const singBoxGuide: TutorialGuide = {
  title: 'sing-box MT · iOS / iPadOS',
  intro: '用 Apple 客户端载入原生 sing-box 配置，经系统授权后从仪表板连接。',
  status: '需要原生配置',
  note: '本站当前使用 Clash YAML，没有提供原生 sing-box JSON 订阅。使用畅游 VPN 的套餐请选择 Karing，避免把 Clash 地址导入原生客户端。',
  prerequisites: [
    '有服务方提供的原生 sing-box JSON 文件或远程配置 URL，适配客户端版本。',
    '设备满足官方应用要求，已准备自己的 Apple 账户和 App Store 安装条件。',
  ],
  steps: [
    { title: '安装 sing-box Apple 客户端', text: '从本页的商店按钮打开 sing-box MT，核对应用和开发者后获取。打开客户端，在首次引导或首次启用时按 iOS 提示授权增加 VPN 配置。' },
    { title: '在 Profiles 添加原生配置', text: '打开 Profiles（配置），点击新增。已有 JSON 文件时使用本地导入入口；服务方提供远程地址时选择远程类型，填写名称和对应 URL。等待下载和校验完成，确认条目出现在配置列表里。' },
    { title: '在 Dashboard 选中并启用', text: '回到 Dashboard（仪表板），从列表中选择刚导入的配置，打开 Enabled 或当前版本的连接开关。首次提示需要 VPN 授权时，确认应用名称并完成系统验证。' },
    { title: '检查分组与连接状态', text: '若服务方配置定义了可以切换的分组，可在 Groups 中查看可选通道，再测试实际访问。很多原生配置没有分组按钮，是否显示由其自身内容决定。' },
    { title: '刷新远程配置或停止服务', text: '服务方调整配置后，从 Profiles 更新原有远程配置，再回到仪表板确认运行的是新版本。结束使用时关闭 Enabled，并检查系统 VPN 状态。' },
  ],
  faqs: [
    { question: '为什么导入本站链接提示格式错误？', answer: '本站订阅是 Clash YAML，与原生 sing-box JSON 的字段不同。使用畅游 VPN 套餐请选 Karing。如果服务方明确提供原生配置，才按本教程导入对应地址。' },
  ],
  sources: [
    { label: 'sing-box 官方 Apple 客户端文档', href: 'https://sing-box.sagernet.org/clients/apple/' },
    { label: 'sing-box 官方配置文档', href: 'https://sing-box.sagernet.org/configuration/' },
  ],
};

const appleIdGuide: TutorialGuide = {
  title: 'Apple ID / Apple 账户',
  intro: '创建或核对自己的 Apple 账户，然后用 App Store 安装 VPN 客户端。',
  status: '账户准备',
  prerequisites: ['有可接收验证的个人邮箱和手机号。', '可以访问 Apple 账户网站或设备上的 App Store。'],
  steps: [
    {
      title: '创建个人账户并验证',
      text: '已有 Apple 账户可直接使用。新用户打开 Apple 官方账户页面创建，填写真实资料并设置自己的强密码，按流程验证邮箱与手机号。验证码只在你发起操作的 Apple 页面输入。',
    },
    {
      title: '在 App Store 完成账户检查',
      text: '打开 App Store，点头像登录，按提示核对账户信息和商店条款。提示补全付款方式、账单或地区信息时，使用自己的有效资料；界面提供的选项随地区和账户状态变化。',
    },
    {
      title: '核对应用可用地区与系统版本',
      text: '从 Karing 教程打开应用详情页，检查获取按钮。提示地区不适用时，在「设置 → Apple 账户 → 媒体与购买项目 → 查看账户」查看当前国家或地区。因迁居需要更改时，先按 Apple 官方说明处理余额、订阅和付款条件。',
      link: { label: '查看 Karing 下载与安装', href: '/docs?platform=ios&client=karing#tutorial' },
    },
    {
      title: '获取应用并导入畅游 VPN 订阅',
      text: '在商店获取客户端，根据设备提示完成验证。安装完成后回到畅游 VPN 登录，打开对应客户端教程，按其中的步骤复制订阅地址与导入配置。',
    },
  ],
  faqs: [
    { question: '已有 Apple 账户，但找不到应用怎么办？', answer: '优先打开本页教程里的应用详情链接，核对商店地区、应用名称和系统版本。如果账户无法验证，可通过 Apple 官方恢复页处理。' },
    { question: 'Apple 密码要填在畅游 VPN 吗？', answer: 'Apple 账号用于商店安装，畅游 VPN 使用本站登录流程。两套账号各自管理，Apple 密码和验证码只输入 Apple 官方界面。' },
  ],
  sources: [
    { label: 'Apple 账户管理', href: 'https://account.apple.com/' },
    { label: 'Apple 官方创建账户指南', href: 'https://support.apple.com/108647' },
    { label: 'Apple 官方地区变更说明', href: 'https://support.apple.com/118283' },
    { label: 'Apple 官方账户恢复', href: 'https://iforgot.apple.com/' },
  ],
};

const mihomoGuide: TutorialGuide = {
  title: 'MetaCubeX · mihomo / MetaCubeXD',
  intro: '在 Ubuntu 运行 mihomo 内核，用本地管理面板查看节点并切换通道。',
  status: 'Clash 配置 · 命令行进阶',
  note: 'mihomo 运行后才有代理服务，MetaCubeXD 是用于管理内核的网页面板。希望使用桌面图形客户端时，可选择本系统的 Clash Verge 或 Hiddify。',
  prerequisites: [...requirements, '能在终端安装本地 DEB，能编辑和保存 YAML 配置。'],
  steps: [
    {
      title: '选择 CPU 架构并安装内核',
      text: '用终端检查架构，amd64 设备选择 x64，arm64 设备选择 ARM64。下载对应的 mihomo DEB，从下载目录用 apt 安装并查看版本。把命令中的文件名替换成你的实际文件名。',
      code: 'dpkg --print-architecture\nsudo apt install ./实际下载的mihomo文件名.deb\nmihomo -v',
    },
    subscription,
    {
      title: '保存本地配置并校验',
      text: '在自己的浏览器打开订阅地址，下载返回的 Clash YAML。先准备本机目录，再把文件放进去，命名为 config.yaml。执行检查，只有校验通过才启动内核。',
      code: 'mkdir -p ~/.config/mihomo\nmihomo -t -f ~/.config/mihomo/config.yaml',
    },
    {
      title: '启动内核并设置本地代理',
      text: '在终端运行内核并观察报错。本站配置的默认混合代理监听端口为 7890。在使用代理的浏览器或系统设置中，填写主机 127.0.0.1、端口 7890。先测通一个应用再调整其他应用的代理。',
      code: 'mihomo -d ~/.config/mihomo',
    },
    {
      title: '配置本机控制接口和面板',
      text: '需要面板时，先下载官方发布的本地面板文件，再按 mihomo 官方说明设置 external-ui 目录，生成自己的强 secret。将 external-controller 绑定到 127.0.0.1:9090，重新检查配置并启动。控制接口仅供本机访问。',
    },
    {
      title: '在面板选择 AutoSelect 通道',
      text: '若内核已配置并托管本地面板，通常从浏览器打开 http://127.0.0.1:9090/ui/。首次连接面板时填入本机控制地址和刚设置的 secret。打开代理分组，选中 AutoSelect 中可用的线路，并在已配置代理的应用里验证。',
    },
    {
      title: '更新节点并恢复网络设置',
      text: '需要刷新节点时，使用原订阅地址下载新 YAML，保留自己的面板、控制接口和 secret 设置。检查配置后重启内核。结束使用时在终端停止进程，再关闭应用或系统中的手动代理。',
    },
  ],
  faqs: [
    ...commonFaqs,
    { question: '面板可访问，浏览器却没有使用代理？', answer: '面板走本机控制端口 9090，浏览器代理使用 7890。确认内核正在运行，并核对应用中设置的代理主机与端口。若日志说端口被占用，先检查本机是否已经运行另一个代理客户端。' },
  ],
  sources: [
    { label: 'mihomo 官方安装文档', href: 'https://wiki.metacubex.one/startup/' },
    { label: 'mihomo 官方管理面板说明', href: 'https://wiki.metacubex.one/startup/web/' },
    { label: 'mihomo 官方控制接口配置', href: 'https://wiki.metacubex.one/en/config/general/' },
    { label: 'MetaCubeXD 官方项目', href: 'https://github.com/MetaCubeX/metacubexd' },
  ],
};

export function guideFor(platform: TutorialPlatform, client: TutorialClientId): TutorialGuide {
  if (!platform.clients.includes(client)) throw new Error('该系统没有此客户端教程');

  switch (client) {
    case 'clash':
    case 'hiddify':
      if (platform.id === 'ios') throw new Error('该系统没有此客户端教程');
      return client === 'clash' ? clashGuide(platform.id) : hiddifyGuide(platform.id);
    case 'anyconnect':
      if (platform.id === 'ubuntu') throw new Error('该系统没有此客户端教程');
      return anyConnectGuide(platform.id);
    case 'pptp': return pptpGuide(platform.id);
    case 'karing': return karingGuide;
    case 'sing-box': return singBoxGuide;
    case 'apple-id': return appleIdGuide;
    case 'metacubex': return mihomoGuide;
  }
}
