import type { TutorialClientId, TutorialPlatform } from './tutorials';

export type GuideStep = { title: string; text: string; code?: string };
export type TutorialGuide = {
  title: string; intro: string; note?: string; status: string;
  prerequisites: string[]; steps: GuideStep[];
  faqs: { question: string; answer: string }[];
  sources: { label: string; href: string }[];
};
const subscription: GuideStep = {
  title: '获取并保存专属订阅地址',
  text: '在个人中心确认套餐已开通且未到期。首次生成订阅链接后立即复制并妥善保存，页面刷新后不会再次显示原链接。多台设备使用同一个已保存地址；重新生成会废止旧地址，所有设备都需要重新导入。',
};
const requirements = ['已在本站登录并开通套餐，账户还有有效期和可用流量。', '已保存个人中心生成的完整订阅地址，运营方已经配置可用通道。'];
const commonFaqs = [
  { question: '订阅导入失败、没有节点怎么办？', answer: '先确认复制的是完整订阅链接。返回个人中心检查套餐有效期和剩余流量；链接被重新生成后，所有设备都要换用新链接。若页面提示 No provisioned node available，需要管理员配置线路。不要把链接发到公开网站或在线转换工具。' },
  { question: '电脑可用，手机却无法导入？', answer: '手机上的 localhost / 127.0.0.1 指向手机本身，不能访问电脑的本地开发服务。请使用手机能访问的正式 HTTPS 站点生成的订阅地址，并确认该站点在当前网络可访问。' },
];
const clashDocs = 'https://www.clashverge.dev/guide/quickstart.html';
const hiddifyInstall = 'https://hiddify.com/app/How-to-install-Hiddify-app/';
const hiddifyUsage = 'https://hiddify.com/app/How-to-use-Hiddify-app/';
const ciscoOverview = 'https://www.cisco.com/site/us/en/products/security/secure-client/index.html';
export const ciscoDownloads = 'https://software.cisco.com/download/home';
export const ciscoAndroid = 'https://play.google.com/store/apps/details?id=com.cisco.anyconnect.vpn.android.avf';

export function guideFor(platform: TutorialPlatform, client: TutorialClientId): TutorialGuide {
  if (!platform.clients.includes(client)) throw new Error('该系统没有此客户端教程');
  const os = platform.id;
  if (client === 'clash') {
    const android = os === 'android';
    const install: GuideStep = os === 'windows' ? { title: '选择 Windows 架构并安装', text: '在设置 → 系统 → 系统信息查看系统类型，选择上方 x64 或 ARM64 安装包。打开下载的 EXE，按向导完成安装。若客户端无法启动，先查看官方安装说明中的系统版本与 WebView2 要求。' }
      : os === 'macos' ? { title: '选择 Mac 芯片并安装', text: '在苹果菜单 → 关于本机查看芯片。Apple 芯片选择 ARM64，Intel 选择 x64。打开 DMG，将 Clash Verge 拖入“应用程序”，从该目录启动；系统若提示不兼容，请核对芯片和官方系统要求。' }
      : os === 'ubuntu' ? { title: '安装对应架构的 DEB', text: '终端执行 uname -m 查看架构：x86_64 选 x64，aarch64 选 ARM64。下载上方 DEB，用软件安装器安装，或在下载目录执行下方命令，将文件名换成实际下载文件名。', code: 'sudo apt install ./Clash.Verge_版本_架构.deb' }
      : { title: '安装安卓客户端', text: '下载上方 Clash Meta for Android 通用 APK，打开文件并按 Android 的安装提示操作。首次授权应仅授予你确认来源的安装文件；完成后打开客户端。' };
    return {
      title: android ? 'Clash Meta for Android' : 'Clash Verge Rev', intro: '用 Clash 订阅导入本站通道，选择节点后开启连接。', status: '支持本站 Clash 订阅', prerequisites: requirements,
      steps: [install, subscription,
        { title: '导入并选中配置', text: android ? '进入“配置”，新建配置并选择从 URL 导入，粘贴完整地址，填写名称后保存。更新完成后点选这份配置，再返回首页。' : '进入“订阅”，粘贴完整订阅地址并导入。等待下载完成，选中这份订阅；若修改过订阅地址，请编辑或重新导入后再选中。' },
        { title: '选择通道并开启连接', text: android ? '进入代理列表，在 AutoSelect 分组手动选择一个通道。返回首页启动连接，按 Android 系统弹窗允许 VPN；需要切换时在分组里重新选择。' : '在代理页面的 AutoSelect 分组中手动选择一个通道，然后开启“系统代理”。需要接管不遵循系统代理的应用时，再按官方教程配置 TUN 和所需服务权限。' },
        { title: '更新订阅与停止使用', text: android ? '套餐或通道变更后，在配置列表更新订阅并重新选中；无需为了更新节点在网站重新生成链接。停止时关闭客户端连接。' : '在“订阅”页面更新当前配置，再确认代理分组。停止时先关闭系统代理及已开启的 TUN，避免退出客户端后应用仍指向已经停止的本地代理。' }],
      faqs: [...commonFaqs, { question: '为什么浏览器可用，其他软件仍然不通？', answer: android ? '检查客户端连接开关和分应用规则，确认目标应用没有被排除；同时运行的其他 VPN 可能影响连接。' : '部分应用不会读取系统代理。请先检查其代理设置；确实需要 TUN 时按官方文档配置，不要同时开启多个客户端接管网络。' }],
      sources: android ? [{ label: 'Android 官方项目与安装说明', href: 'https://github.com/MetaCubeX/ClashMetaForAndroid' }] : [{ label: '官方快速入门', href: clashDocs }, { label: '官方安装与系统要求', href: 'https://www.clashverge.dev/install.html' }],
    };
  }
  if (client === 'hiddify') {
    const install = os === 'windows' ? '下载上方 Windows x64 EXE 安装包，按向导安装。请先确认设备能运行该架构的程序，其他架构以官方安装指南实际提供的版本为准。'
      : os === 'macos' ? '下载上方 Mac DMG，打开后将应用放入“应用程序”，启动 Hiddify。安装要求与芯片兼容性以官方说明为准。'
      : os === 'ubuntu' ? '按 x64 / ARM64 选择上方 DEB。使用 Ubuntu 软件安装器安装，或在下载目录使用 apt install ./实际文件名.deb。完成后从应用菜单打开 Hiddify。'
      : '下载上方 Android 通用 APK，按系统提示安装，打开 Hiddify。安装来源和所需 Android 版本可在官方安装指南核对。';
    return {
      title: 'Hiddify', intro: '添加个人订阅，选中配置并连接；电脑与手机使用同一份订阅地址。', status: '支持本站 Clash 订阅', prerequisites: requirements,
      steps: [{ title: '安装 Hiddify', text: install }, subscription,
        { title: '添加订阅配置', text: '首页点击“＋”，选择剪贴板导入；也可手动添加，填写名称并将订阅地址放入 URL 字段，保存后选中该配置。导入的是订阅链接，不是网站首页地址。' },
        { title: '连接并选择通道', text: os === 'android' ? '点击连接按钮，允许 Android 的 VPN 连接请求。在代理列表选择套餐里的可用通道，连接后检查实际访问效果。' : '首次连接按客户端提示选择系统代理或 VPN 模式。系统代理用于支持该代理的应用；VPN 模式需要安装服务并授予系统请求的管理员权限。随后在代理列表选择通道。' },
        { title: '更新与多设备导入', text: '配置卡片的更新按钮用于刷新通道。其他设备可粘贴同一个订阅地址；也可使用客户端分享订阅生成的二维码，由另一台设备的客户端扫码导入。二维码同样包含个人访问凭据，请勿公开。' },
        { title: '断开连接', text: '停止使用时关闭连接开关。电脑端若另外开启了系统代理，退出前也关闭该模式，确保其他应用恢复正常网络设置。' }],
      faqs: [...commonFaqs, { question: '一直显示 Connecting 怎么办？', answer: '先更新当前配置，再更换套餐内的其他通道。检查系统 VPN 授权及电脑端服务是否安装成功，并暂停其他正在运行的 VPN；仍失败时保留错误信息交给管理员排查。' }],
      sources: [{ label: '官方安装指南', href: hiddifyInstall }, { label: '官方使用与扫码说明', href: hiddifyUsage }],
    };
  }
  if (client === 'karing') return {
    title: 'Karing', intro: '在 iPhone / iPad 导入本站订阅，选择通道并授权 VPN 连接。', status: '支持本站 Clash 订阅', prerequisites: [...requirements, '可正常使用 App Store 的个人 Apple 账户；客户端可用地区及系统要求以商店为准。'],
    steps: [{ title: '从 App Store 安装', text: '点击上方 App Store 按钮，在 iPhone / iPad 上获取 Karing。使用自己的 Apple 账户完成商店验证；应用不可用时按 Apple 的地区与设备规则核实，不需要安装源码。' }, subscription,
      { title: '添加配置链接', text: '打开 Karing，在设置菜单进入“添加配置”，选择添加配置链接，粘贴订阅地址并确认。也可使用客户端提供的剪贴板或二维码导入入口。等待配置读取完成。' },
      { title: '选择服务器并连接', text: '返回主屏，点击服务器名称进入列表，选择套餐里的可用通道，再打开连接开关。首次连接允许系统添加 VPN 配置，按 iOS 的系统验证流程完成授权。' },
      { title: '更新配置或切换设备', text: '在“我的配置”更新已有订阅；另一台设备导入同一地址即可。网站若重新生成了订阅链接，需要在每台设备替换旧地址。停止时关闭连接开关。' }],
    faqs: [...commonFaqs, { question: 'App Store 搜不到或提示地区不可用？', answer: '从本页的具体应用商店入口打开，核对当前 Apple 账户地区与设备系统版本。Apple 账户与畅游 VPN 账号分别管理，VPN 登录不会更改商店地区。' }],
    sources: [{ label: '官方快速使用教程', href: 'https://karing.app/quickstart' }, { label: '官方安装与系统要求', href: 'https://karing.app/download' }],
  };
  if (client === 'anyconnect') return {
    title: 'Cisco Secure Client · AnyConnect', intro: '用于连接另行提供的 Cisco VPN 网关，需要对应的服务器与认证信息。', status: '需要专用网关',
    note: '本站目前提供 Clash 订阅，没有 AnyConnect 网关。本站订阅 URL 和畅游 VPN 账号不能用于 AnyConnect 认证；使用本站套餐请选择 Clash、Hiddify，或 iOS 上的 Karing。',
    prerequisites: ['已经从网关管理员取得有权使用的 Cisco 网关地址和登录方式。', '具有该网关所需的账号、组织认证或证书；这些信息无法用本站订阅替代。'],
    steps: [{ title: '取得适合设备的安装包', text: os === 'ios' ? '点击上方 Cisco 的 App Store 按钮安装 Cisco Secure Client。' : os === 'android' ? '可以从下方 Cisco 的 Google Play 官方页面安装。若需要 APK，由网关管理员提供授权文件；本页直链未配置时保持空白。' : '由网关管理员提供对应 Windows 或 macOS 的授权安装包，或登录 Cisco 官方下载中心获取。安装包直链暂未配置时，请联系该网关管理员取得文件。' },
      { title: '新建网关连接', text: os === 'ios' || os === 'android' ? '打开客户端，进入连接列表并新增连接，填写管理员提供的描述和服务器地址。不要把本站的 Clash 订阅链接放入服务器地址。' : '打开 Cisco Secure Client 的 VPN 模块，在服务器地址栏填写管理员提供的网关地址，点击 Connect；证书、连接组与配置文件按组织要求设置。' },
      { title: '完成网关认证', text: '按该网关的提示输入组织账号、一次性验证码或选择指定证书。系统要求建立 VPN 时按提示授权；若证书或账号失败，联系该网关管理员核对，不要反复尝试本站短信验证码。' },
      { title: '连接与断开', text: '确认客户端显示 Connected 后使用网关允许的资源；停止时点击 Disconnect。线路、权限、有效期和故障处理由该网关的服务方管理。' }],
    faqs: [{ question: '为什么订阅地址无法连接？', answer: 'Clash 订阅是通道配置文件，AnyConnect 需要专用网关及认证。两者不可互换；本页只是说明对应软件的使用条件，不表示已为你开通该网关。' }, { question: 'Windows / Mac 为什么没有直接下载按钮？', answer: '当前没有配置可用的授权安装包地址。运营方配置对应的授权安装包后，这里会显示下载按钮；此前请联系该网关管理员获取。' }],
    sources: [{ label: 'Cisco 官方产品说明', href: ciscoOverview }, { label: 'Cisco 官方下载中心（需授权）', href: ciscoDownloads }, ...(os === 'android' ? [{ label: 'Android 官方 Google Play 安装入口', href: ciscoAndroid }] : [])],
  };
  if (client === 'pptp') {
    const windows = os === 'windows', ubuntu = os === 'ubuntu';
    return {
      title: 'PPTP · 系统 VPN 连接', intro: 'PPTP 是服务器连接协议，没有适用于所有系统的独立安装包。', status: '本站未提供此协议',
      note: '本站没有 PPTP 服务器、账号或密码。现有 Clash 订阅不能用作 PPTP 地址；请使用兼容本站订阅的客户端。',
      prerequisites: ['只有另行取得 PPTP 服务方的服务器、账号与认证参数，才能配置该服务。', '系统是否支持该协议，以系统设置和服务方要求为准。'],
      steps: [{ title: '确认服务与系统支持', text: windows ? '若你另有 PPTP 服务，在 Windows 设置 → 网络和 Internet → VPN 中查看“添加 VPN”及协议选项。本站套餐不包含这些服务器和认证参数。' : ubuntu ? '若你另有 PPTP 服务，在设置 → 网络 → VPN → 添加中查看协议列表；所需插件由该服务方提供安装说明。' : os === 'android' ? '先查看手机系统的 VPN 类型。不同 Android 版本和厂商提供的协议不同，若没有 PPTP 选项，请联系该服务方确认支持方式。' : '当前 Apple 系统应使用其支持的 VPN 协议或兼容客户端。本页不提供恢复旧版 PPTP 的安装包；请使用 Karing 或 Clash / Hiddify 导入本站订阅。' },
        { title: '仅配置另有授权的服务器', text: '如果系统和服务方均支持，按该服务方说明填写服务器、认证参数和账号后连接。不要填写本站首页或订阅 URL，也不要使用畅游 VPN 的短信验证码作为网关密码。' },
        { title: '使用本站的现有套餐', text: '从左侧选择本系统的 Clash、Hiddify 或 Karing 教程，在个人中心取得订阅地址并导入该客户端，无需创建 PPTP 连接。' }],
      faqs: [{ question: '这里为什么不提供 EXE / APK 下载？', answer: 'PPTP 是协议，本页没有独立软件可下载。本页无需额外下载，本站也未提供该协议的服务端。' }],
      sources: windows ? [{ label: '微软系统 VPN 配置说明', href: 'https://support.microsoft.com/en-gb/windows/experience/connectivity-networking/connect-to-a-vpn-in-windows' }] : ubuntu ? [{ label: 'Ubuntu 官方 VPN 设置说明', href: 'https://help.ubuntu.com/stable/ubuntu-help/net-vpn-connect.html' }] : os === 'ios' ? [{ label: 'Karing 官方安装说明', href: 'https://karing.app/download' }] : [{ label: '兼容客户端安装说明', href: hiddifyInstall }],
    };
  }
  if (client === 'sing-box') return {
    title: 'sing-box MT · iOS / iPadOS', intro: '官方 Apple 客户端使用原生 sing-box 配置，需要与客户端版本匹配的 JSON。', status: '需要原生配置',
    note: '本站当前提供 Clash YAML，不提供 sing-box 原生 JSON 订阅。请勿将本站链接直接当作原生配置导入；使用本站套餐可选择左侧 Karing 教程。',
    prerequisites: ['已取得对应服务方提供的原生 sing-box 配置，不是 Clash YAML。', '客户端版本、配置版本及 Apple 设备满足该服务方要求。'],
    steps: [{ title: '安装官方客户端', text: '使用上方商店入口获取 sing-box MT。官方应用名称与历史版本可能不同，以商店开发者和官方 Apple 客户端文档为准。' },
      { title: '取得兼容配置', text: '向提供该线路的服务方索取与当前客户端版本匹配的原生 JSON 文件或远程配置 URL。不要将 YAML 文件改个扩展名当作 JSON，也不要公开个人配置供第三方转换。' },
      { title: '创建并选中配置', text: '在配置列表新增本地或远程配置，填写该服务方提供的文件或 URL，更新成功后选中。字段名称按当前客户端版本显示为准。' },
      { title: '授权连接并更新', text: '启动配置并允许 iOS 添加 VPN。远程配置变更后在配置列表更新；停止时关闭连接。若出现配置校验错误，联系提供原生配置的服务方核对版本和字段。' }],
    faqs: [{ question: '为什么本站链接导入提示格式错误？', answer: '本站返回 Clash YAML，而本客户端需要原生 sing-box 配置。请在本站使用 Karing；下载 sing-box 软件不会自动为账户新增另一种订阅格式。' }],
    sources: [{ label: '官方 Apple 客户端文档', href: 'https://sing-box.sagernet.org/clients/apple/' }, { label: '官方配置格式文档', href: 'https://sing-box.sagernet.org/configuration/' }, { label: '官方 Apple 客户端项目', href: 'https://github.com/SagerNet/sing-box-for-apple' }],
  };
  if (client === 'apple-id') return {
    title: 'Apple ID / Apple 账户', intro: '准备自己的 Apple 账户，以便在 App Store 安装对应客户端。', status: '账户准备，无需软件安装包',
    prerequisites: ['可接收验证信息的个人手机号和邮箱。', 'Apple 账户与畅游 VPN 账号分别管理，不共享密码或验证码。'],
    steps: [{ title: '创建或登录自己的 Apple 账户', text: '打开下方 Apple 账户官网。已有账户直接登录；首次使用点击创建账户，按 Apple 要求填写资料并验证手机号和邮箱。' },
      { title: '在 App Store 完成登录', text: '打开设备的 App Store，点击头像并登录自己的 Apple 账户。需要验证或补全资料时在 Apple 官方界面完成，不要把 Apple 密码输入畅游 VPN。' },
      { title: '打开具体客户端的商店页', text: '返回左侧 Karing 或其他 iOS 客户端教程，使用该页面的具体 App Store 安装入口。能否获取应用由账户地区、设备与系统要求决定。' },
      { title: '安装后导入本站订阅', text: '安装 Karing 后，按 Karing 教程在个人中心生成并保存订阅地址，导入并授权 VPN。Apple 账户本身不包含本站套餐或线路。' }],
    faqs: [{ question: '忘记 Apple 账户密码怎么办？', answer: '通过下方 Apple 官方账户恢复入口处理。畅游 VPN 不能代为找回 Apple 密码，也不提供共享 Apple 账户。' }],
    sources: [{ label: 'Apple 官方账户管理与创建', href: 'https://account.apple.com/' }, { label: 'Apple 官方创建账户指南', href: 'https://support.apple.com/108647' }, { label: 'Apple 官方账户恢复', href: 'https://iforgot.apple.com/' }],
  };
  return {
    title: 'MetaCubeX · mihomo / MetaCubeXD', intro: 'Ubuntu 进阶用法：先运行 mihomo 内核，再通过面板选择通道。', status: 'Clash 配置 · 命令行进阶',
    note: 'MetaCubeXD 只是管理界面，需要已运行的 mihomo 内核。初次使用 Ubuntu 图形桌面的用户可先选择 Clash 或 Hiddify。', prerequisites: [...requirements, '能在终端安装软件、保存配置文件并设置应用代理。'],
    steps: [{ title: '安装对应架构的 mihomo', text: 'uname -m 输出 x86_64 时选择 x64，aarch64 时选择 ARM64。下载上方 DEB，在下载目录执行 apt install ./实际文件名.deb。安装后检查程序版本。', code: 'mihomo -v' }, subscription,
      { title: '保存并检查 Clash 配置', text: '在自己的浏览器打开已保存的订阅地址，将下载的 YAML 保存为 ~/.config/mihomo/config.yaml。不要将订阅地址发送给其他网站。先创建目录、放入文件，再检查配置。', code: 'mkdir -p ~/.config/mihomo\nmihomo -t -f ~/.config/mihomo/config.yaml' },
      { title: '运行内核并设置应用代理', text: '运行下方命令，并在应用或 Ubuntu 的网络代理设置中使用 HTTP/SOCKS 主机 127.0.0.1、端口 7890。这是本机客户端端口，不是节点服务器地址。终端停止内核后，记得关闭应用中的手动代理。', code: 'mihomo -d ~/.config/mihomo' },
      { title: '按官方文档配置管理面板', text: '需要切换通道时，在本机配置中增加 external-controller: 127.0.0.1:9090 和自己生成的强 secret，按下方官方面板说明安装本地面板并设置 external-ui。重启内核后，从面板连接本机控制地址，输入自己的 secret，在 AutoSelect 分组选择节点。不要把控制接口暴露到公网。' },
      { title: '更新订阅', text: '停止内核，使用原订阅地址重新下载配置，检查后重新启动。覆盖文件前保留自己添加的控制接口、密钥和本地面板设置；仅更新通道无需在网站重新生成链接。' }],
    faqs: [...commonFaqs, { question: '面板打开了，但应用仍无法上网？', answer: '确认 mihomo 内核正在运行、配置检查成功，以及目标应用使用本机 127.0.0.1:7890 代理。管理面板不承担代理流量，打开面板不会自动设置系统网络。' }],
    sources: [{ label: '官方安装文档', href: 'https://wiki.metacubex.one/startup/' }, { label: '官方管理面板说明', href: 'https://wiki.metacubex.one/startup/web/' }, { label: '官方控制接口配置', href: 'https://wiki.metacubex.one/en/config/general/' }, { label: 'MetaCubeXD 官方项目', href: 'https://github.com/MetaCubeX/metacubexd' }],
  };
}
