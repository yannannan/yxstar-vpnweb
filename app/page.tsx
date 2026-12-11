import Link from "next/link";
import { DeviceNetwork } from "@/components/device-network";

const steps = [
  { title: "下载VPN客户端", text: "选择适合自己设备的客户端。", href: "/docs#clients", icon: "↓" },
  { title: "购买订阅套餐", text: "登录账号，选择所需订阅。", href: "/plans", icon: "◇" },
  { title: "复制订阅地址", text: "在个人中心获取专属地址。", href: "/dashboard", icon: "⧉" },
  { title: "一键导入VPN客户端", text: "将订阅地址导入客户端。", href: "/docs#subscribe", icon: "↗" },
  { title: "完成", text: "选择网络通道，开启连接。", href: "/docs#connect", icon: "✓" },
];
const countries = [
  ["jp", "日本", "Japan"], ["us", "美国", "United States"], ["ca", "加拿大", "Canada"],
  ["kr", "韩国", "South Korea"], ["in", "印度", "India"], ["de", "德国", "Germany"],
  ["sg", "新加坡", "Singapore"], ["nl", "荷兰", "Netherlands"], ["gb", "英国", "United Kingdom"],
];

export default function HomePage() {
  return <main className="home-page">
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy">
        <div className="eyebrow">YXSTAR MAITONG VPN <span className="eyebrow-dot" /></div>
        <h1>稳定VPN加速，<br /><span className="gradient-text">多国家网络链接</span><br />通道不限速。</h1>
        <p className="hero-subtitle">免费试用7天，一个账号，多个终端使用。</p>
        <div className="hero-client"><img src="/images/clash-verge.png" alt="Clash Verge 猫图标" width="42" height="42" /><div><strong>Clash Verge</strong><span>订阅导入，轻松连接</span></div><span className="client-check" aria-hidden="true">✓</span></div>
        <div className="hero-buttons"><Link className="btn btn-primary" href="/free">免费体验7天 <span aria-hidden="true">↗</span></Link><Link className="btn btn-outline-light" href="/plans">查看订阅套餐 <span aria-hidden="true">→</span></Link></div>
        <div className="hero-platforms"><span>Windows</span><span>macOS</span><span>Linux</span><span>Android</span><span>iOS</span></div>
      </div>
      <DeviceNetwork />
    </div></section>
    <section className="section container" aria-labelledby="steps-title">
      <div className="section-heading"><span className="section-kicker">GET CONNECTED</span><h2 id="steps-title">无限畅链接步骤</h2><p>从下载到连接，五步轻松开启。</p></div>
      <ol className="connection-steps">{steps.map((step, index) => <li key={step.title}>
        <Link href={step.href} className="connection-step"><div className="step-top"><span className="step-icon" aria-hidden="true">{step.icon}</span><span className="step-index">0{index + 1}</span></div><h3>{step.title}</h3><p>{step.text}</p></Link>
      </li>)}</ol>
    </section>
    <section className="section section-muted channel-section" aria-labelledby="channels-title"><div className="container">
      <div className="section-heading"><span className="section-kicker">GLOBAL NETWORK</span><h2 id="channels-title">支持网络通道</h2><p>多国家网络通道，一个账号自由选择。</p></div>
      <ul className="country-grid">{countries.map(([code, name, english]) => <li className="country-card" key={code}><img src={`/flags/${code}.svg`} alt={`${name}国旗`} width="56" height="42" loading="lazy" /><div><h3>{name}</h3><span>{english}</span></div><span className="country-arrow" aria-hidden="true">↗</span></li>)}</ul>
      <p className="channel-note">可用通道与设备数量以所选套餐和客户端实际展示为准。</p>
    </div></section>
    <section className="section container cta-section"><div><span className="section-kicker">ONE ACCOUNT. MORE POSSIBILITIES.</span><h2>从一台设备，到你的每一台设备。</h2><p>宇星脉通VPN，让连接随你而行。</p></div><Link href="/free" className="btn btn-primary">开始免费体验 <span aria-hidden="true">→</span></Link></section>
  </main>;
}
