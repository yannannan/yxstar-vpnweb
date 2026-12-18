import { tutorialClients } from '../lib/tutorials.ts';

const panel = (path, rows, action) => ({ path: path.split(' / '), rows, action });
const subscriptionInput = ['订阅 URL', '粘贴个人中心复制的完整地址'];
const activeConfig = ['当前配置', '畅游 VPN（示例名称）'];
const localAccount = ['账号密码', '输入组织提供的凭据'];

const steps = {
  '核对 Windows 架构并安装': panel('Windows 设置 / 系统 / 系统信息', [
    ['系统类型', 'x64 处理器 → x64 安装包'], ['ARM 处理器', '选择 ARM64 安装包'],
  ], '选对应架构下载'),
  '按 Mac 芯片下载并安装': panel('苹果菜单 / 关于本机 / 芯片', [
    ['Apple 芯片', '选 ARM64 版 DMG'], ['Intel 芯片', '选 x64 版 DMG'],
  ], '拖入「应用程序」'),
  '确认 Ubuntu 架构并安装 DEB': panel('Ubuntu / 终端 / 软件安装', [
    ['dpkg --print-architecture', 'amd64 → x64　·　arm64 → ARM64'], ['本地安装包', 'sudo apt install ./实际文件名.deb'],
  ], '用实际文件名安装'),
  '下载并安装安卓 Clash': panel('教程下载区 / 选择架构 / 安装 APK', [
    ['应用', 'Clash Meta for Android'], ['安装来源', '使用已核对的发布版本'],
  ], '打开安装好的客户端'),
  '复制个人中心的订阅地址': panel('畅游 VPN / 个人中心 / 我的专属订阅链接', [
    ['当前套餐', '先确认套餐已生效'], ['订阅地址', '生成后复制完整链接'],
  ], '复制链接'),
  '确认系统代理与 TUN 的用法': panel('Clash Verge / 设置 / 代理模式', [
    ['系统代理', '先用浏览器测试'], ['TUN', '仅在应用需要时配置'],
  ], '导入订阅前可保持关闭'),
  '添加订阅并选中配置': panel('Clash Verge / 订阅 / 导入', [
    subscriptionInput, ['配置卡片', '显示更新成功后点选'],
  ], '导入'),
  '在代理分组选择节点': panel('Clash Verge / 代理 / AutoSelect', [
    ['延迟测试', '等待列表显示测速结果'], ['当前通道', '点选测试可用的节点'],
  ], '切换节点'),
  '开启系统代理并验证连接': panel('Clash Verge / 设置 / 系统代理', [
    ['系统代理', '开'], ['验证', '回到浏览器检查访问'],
  ], '先测通浏览器'),
  '刷新订阅与还原网络': panel('Clash Verge / 订阅卡片 / 更新', [
    ['日常更新', '更新当前订阅卡片'], ['结束使用', '关闭系统代理和已开启的 TUN'],
  ], '关闭代理后退出'),
  '从 URL 新建并保存配置': panel('Clash 首页 / 配置 / 新配置 → URL', [
    subscriptionInput, ['自动更新（分钟）', '可填 1440，约每 24 小时'],
  ], '保存并点选配置'),
  '启动服务并授予 VPN 权限': panel('Clash 首页 / 启动服务 / Android 授权', [
    activeConfig, ['系统连接请求', '确认发起应用是 Clash'],
  ], '允许建立 VPN'),
  '进入代理列表并选择通道': panel('Clash 首页 / 代理 / AutoSelect', [
    ['延迟测试', '测试几个候选节点'], ['当前选中', '选择能正常响应的节点'],
  ], '换一条通道验证'),
  '更新配置和断开连接': panel('Clash / 配置列表 / 更新', [
    ['更新时间', '先确认已刷新最新配置'], ['首页服务', '不用时停止'],
  ], '停止服务'),
  '安装 Hiddify Windows 版': panel('教程下载区 / Windows / 安装 Hiddify', [
    ['处理器架构', '选与设备对应的安装包'], ['启动入口', '开始菜单 → Hiddify'],
  ], '按安装向导完成'),
  '安装 Hiddify Mac 版': panel('教程下载区 / macOS / 打开 DMG', [
    ['本机芯片', '选择适用的安装包'], ['安装位置', '应用程序 → Hiddify'],
  ], '从「应用程序」启动'),
  '在 Ubuntu 安装 Hiddify': panel('Ubuntu / 终端 / 安装 Hiddify', [
    ['dpkg --print-architecture', '先核对 amd64 或 arm64'], ['DEB', 'sudo apt install ./实际文件名.deb'],
  ], '从应用菜单启动'),
  '在 Android 安装 Hiddify': panel('教程下载区 / Android / 安装 Hiddify', [
    ['商店入口', '下载页面选择 Android 版'], ['手动安装', '使用确认来源的 APK'],
  ], '安装后打开应用'),
  '从剪贴板添加配置': panel('Hiddify 首页 / 新配置 / 剪贴板', [
    ['剪贴板', '已复制畅游 VPN 的订阅链接'], subscriptionInput,
  ], '从剪贴板添加'),
  '用代理列表测速和切换': panel('Hiddify / 代理 / 延迟测试', [
    ['测速', '点击闪电图标（支持的版本）'], ['通道列表', '选一个当前能响应的通道'],
  ], '选中后验证访问'),
  '刷新订阅、分享和断开': panel('Hiddify / 配置卡片 / 更新', [
    ['常规更新', '刷新既有订阅，不轮换地址'], ['退出前', '关闭连接及桌面代理'],
  ], '关闭连接'),
  '打开 VPN 模块并选择连接': panel('Cisco Secure Client / VPN / 连接', [
    ['连接配置', '选择管理员预设的网关'], ['服务器地址', '仅填写组织提供的地址'],
  ], 'Connect'),
  '核对地址并发起连接': panel('Cisco Secure Client / VPN / 连接组', [
    ['服务器', '管理员给出的主机、端口和路径'], ['连接组', '选组织指定的组'],
  ], '发起连接'),
  '完成组织认证和 VPN 授权': panel('Cisco Secure Client / 认证 / 系统授权', [
    localAccount, ['二次验证或证书', '按单位要求完成'],
  ], '完成认证'),
  '确认连接结果与断开': panel('Cisco Secure Client / VPN / 状态', [
    ['已连接', 'Connected'], ['结束使用', '在同一位置点击断开'],
  ], 'Disconnect'),
  '在连接列表添加一条记录': panel('Cisco Secure Client / 连接 / 新增', [
    ['说明', '组织 VPN（示例名称）'], ['服务器地址', '管理员提供的网关'],
  ], '保存并选中记录'),
  '填写服务方提供的连接参数': panel('系统 VPN / 新建连接 / 服务器设置', [
    ['VPN 类型', '设备明确支持 PPTP 时才选择'], ['网关与认证', '用另一服务方提供的参数'],
  ], '保存连接'),
  '连接、核对状态并断开': panel('系统 VPN / 连接列表 / 状态', [
    ['连接结果', '系统需显示已连接'], ['错误提示', '核对网关及认证参数'],
  ], '在列表里断开'),
  '索取当前系统支持的连接方式': panel('系统 VPN / 支持类型 / 服务方', [
    ['系统没有 PPTP', '向提供网关的一方索取兼容协议'], ['畅游 VPN 套餐', '选择本机兼容客户端'],
  ], '查看兼容客户端'),
  '按兼容客户端教程连接': panel('畅游 VPN / 使用教程 / 选择客户端', [
    ['macOS', 'Clash Verge 或 Hiddify'], ['iPhone / iPad', 'Karing'],
  ], '按教程导入本站订阅'),
  '在 App Store 获取 Karing': panel('本页下载区 / App Store / 获取 Karing', [
    ['应用', 'Karing'], ['账户', '使用自己的 Apple 账户'],
  ], '获取'),
  '完成首次启动引导': panel('Karing / 首次启动 / 引导', [
    ['语言和地区', '按实际设备情况选择'], ['网络选项', '初次可用默认值'],
  ], '进入首页'),
  '添加订阅配置': panel('Karing / 设置 / 添加配置链接', [
    subscriptionInput, ['保存后核对', '我的配置 → 已启用'],
  ], '添加'),
  '连接并允许系统添加 VPN': panel('Karing 首页 / 连接开关 / iOS 授权', [
    activeConfig, ['VPN 配置请求', '核对显示的应用名称'],
  ], '允许添加'),
  '在服务器列表测速和切换': panel('Karing 首页 / 服务器名称 / 选择服务器', [
    ['延迟检测', '先测当前网络下的可用节点'], ['选择结果', '点选一个经测试可用的通道'],
  ], '切换后验证'),
  '更新配置或停止连接': panel('Karing / 我的配置 / 更新', [
    ['更新', '刷新现有配置'], ['断开', '关闭首页连接开关'],
  ], '关闭连接'),
  '安装 sing-box Apple 客户端': panel('本页下载区 / App Store / sing-box MT', [
    ['应用', '核对 sing-box MT 与开发者'], ['系统权限', '首次启用时确认 VPN 配置'],
  ], '安装并打开'),
  '在 Profiles 添加原生配置': panel('sing-box / Profiles / 新增', [
    ['本地配置', '导入服务方的 JSON 文件'], ['远程配置', '填写原生配置 URL'],
  ], '保存配置'),
  '在 Dashboard 选中并启用': panel('sing-box / Dashboard / Enabled', [
    ['当前配置', '选中刚导入的原生配置'], ['系统授权', '确认后允许建立 VPN'],
  ], '打开 Enabled'),
  '检查分组与连接状态': panel('sing-box / Dashboard / Groups', [
    ['Groups', '由原生配置定义，可能没有此项'], ['检查连接', '用该服务允许的应用验证'],
  ], '核对实际访问'),
  '刷新远程配置或停止服务': panel('sing-box / Profiles / 更新', [
    ['远程配置', '刷新选中的配置'], ['Dashboard', '停止时关闭 Enabled'],
  ], '关闭 Enabled'),
  '创建个人账户并验证': panel('Apple 官方账户页面 / 创建账户 / 验证', [
    ['个人资料', '填写真实信息'], ['验证', '用自己的手机号和邮箱'],
  ], '完成官方验证'),
  '在 App Store 完成账户检查': panel('App Store / 头像 / 登录', [
    ['Apple 账户', '登录自己的账户'], ['账户检查', '按 Apple 提示核对条款和账单信息'],
  ], '完成账户检查'),
  '核对应用可用地区与系统版本': panel('设置 / 媒体与购买项目 / 查看账户', [
    ['国家或地区', '核对真实商店地区'], ['系统版本', '到应用详情查系统要求'],
  ], '打开应用详情'),
  '获取应用并导入畅游 VPN 订阅': panel('App Store / 获取 Karing / 使用教程', [
    ['安装完成', '回到畅游 VPN 个人中心'], ['订阅地址', '按 Karing 教程导入'],
  ], '打开 Karing 教程'),
  '选择 CPU 架构并安装内核': panel('Ubuntu / 终端 / 安装 mihomo', [
    ['dpkg --print-architecture', 'amd64 → x64　·　arm64 → ARM64'], ['mihomo -v', '安装后检查版本'],
  ], '安装对应架构的 DEB'),
  '保存本地配置并校验': panel('订阅下载 / 本机文件 / 校验', [
    ['保存位置', '~/.config/mihomo/config.yaml'], ['检查命令', 'mihomo -t -f ~/.config/mihomo/config.yaml'],
  ], '检查通过再启动'),
  '启动内核并设置本地代理': panel('Ubuntu 终端 / mihomo / 本机代理', [
    ['本机代理主机', '127.0.0.1'], ['混合代理端口', '7890'],
  ], '在一个应用中验证'),
  '配置本机控制接口和面板': panel('config.yaml / 控制接口 / 面板目录', [
    ['external-controller', '127.0.0.1:9090'], ['secret / external-ui', '自设强密钥与本机面板目录'],
  ], '保存后检验配置'),
  '在面板选择 AutoSelect 通道': panel('本机浏览器 / 面板 / AutoSelect', [
    ['面板地址', 'http://127.0.0.1:9090/ui/'], ['代理分组', '选择 AutoSelect 中的可用通道'],
  ], '核对目标应用'),
  '更新节点并恢复网络设置': panel('原订阅链接 / 更新 YAML / 停止内核', [
    ['更新覆盖前', '保留面板和控制接口配置'], ['关闭后', '还原手动代理设置'],
  ], '停用本机代理'),
};

const pptpPaths = {
  windows: '系统设置 / 网络和 Internet / VPN',
  macos: '系统设置 / VPN / 检查连接类型',
  ios: '设置 / VPN 与设备管理 / VPN',
  android: '手机设置 / 搜索 VPN / 添加网络',
  ubuntu: '系统设置 / 网络 / VPN 添加',
};
const anyConnectInstallPaths = {
  windows: '授权下载 / ZIP 解压或打开安装包 / 开始菜单',
  macos: '授权下载 / 打开 DMG 或 PKG / 应用程序',
  ios: 'App Store / 获取 Cisco Secure Client / 连接列表',
  android: '官方商店或授权 APK / 安装 / 连接列表',
};

export function forStep(platform, client, step) {
  if (step.title === '安装本机版本') return panel(anyConnectInstallPaths[platform.id], [
    ['客户端', 'Cisco Secure Client'], ['连接资料', '由网关管理员提供'],
  ], '启动 VPN 客户端');
  if (step.title === '检查本机支持的 VPN 类型') return panel(pptpPaths[platform.id], [
    ['连接类型', ['macos', 'ios'].includes(platform.id) ? '当前系统无内置 PPTP' : '仅在列表明确出现时配置 PPTP'], ['服务方', '须有独立网关与凭据'],
  ], '先确认系统支持');
  if (step.title === '启动连接并检查系统授权') {
    return platform.id === 'android'
      ? panel('Hiddify 首页 / 连接按钮 / Android 授权', [activeConfig, ['VPN 请求', '核对 Hiddify 后允许']], '启动连接')
      : panel('Hiddify 设置 / 连接模式 / 首页连接', [['系统代理', '适合先用浏览器测试'], ['VPN 或 TUN', '需要时依客户端提示授权']], '启动连接');
  }
  const drawing = steps[step.title];
  if (!drawing) throw new Error('没有配图数据：' + platform.id + '/' + client + ' ' + step.title);
  return drawing;
}

export function forPreparation(platform, client) {
  if (client === 'apple-id') return panel('准备 / 个人资料 / App Store', [
    ['个人邮箱', '可接收 Apple 验证'], ['个人手机号', '可接收验证短信'],
  ], '使用自己的账户');
  if (client === 'anyconnect' || client === 'pptp') return panel('准备 / 设备支持 / 网关信息', [
    ['连接地址', '组织或服务方提供的专用网关'], ['认证信息', client === 'anyconnect' ? '组织账号、证书或二次认证' : '独立的 PPTP 账号与参数'],
  ], '向网关管理员核对');
  if (client === 'sing-box') return panel('准备 / App Store / 配置文件', [
    ['应用', 'sing-box MT'], ['配置', '服务方提供的原生 JSON 或远程 URL'],
  ], '先准备原生配置');
  return panel('准备 / 安装客户端 / 本站账号', [
    ['套餐', '已生效且有可用流量'], ['设备', client === 'karing' ? '可在 App Store 获取 Karing' : '选择适合设备架构的客户端'],
  ], '到个人中心获取订阅');
}

export function forOverview(platform) {
  return panel('使用教程 / ' + platform.name + ' / 客户端', [
    ['本站订阅', platform.id === 'ios' ? 'Karing' : 'Clash 或 Hiddify'],
    ['其他教程', platform.clients.filter(id => id !== 'clash' && id !== 'hiddify' && id !== 'karing').map(id => tutorialClients[id].name).join(' · ')],
  ], '在下方选择客户端');
}

export function forTroubleshooting(platform, client) {
  if (client === 'apple-id') return panel('App Store / 账户检查 / 应用详情', [
    ['登录问题', '在 Apple 官方页面验证或恢复'], ['找不到应用', '核对商店地区与系统要求'],
  ], '按实际提示核对');
  if (client === 'anyconnect' || client === 'pptp') return panel('连接故障 / 网关地址 / 认证提示', [
    ['到不了网关', '核对地址、端口和组织网络要求'], ['认证失败', '联系该网关的管理员核对凭据'],
  ], '记录客户端提示');
  if (client === 'sing-box') return panel('导入故障 / Profiles / Dashboard', [
    ['格式错误', '确认服务方提供原生 sing-box JSON'], ['启动失败', '查看配置校验与 VPN 授权'],
  ], '按错误提示处理');
  return panel('连接故障 / 当前配置 / 通道列表', [
    ['导入失败', '检查订阅 URL、套餐与剩余流量'], ['连不上', '换可用通道，复查系统授权或代理设置'],
  ], '先查当前配置');
}
