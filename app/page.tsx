import Link from "next/link";
import { DeviceNetwork } from "@/components/device-network";

const steps = [
  { title: "下载VPN客户端", text: "选择适合自己设备的客户端。", href: "/docs#clients" },
  { title: "购买订阅套餐", text: "登录账号，选择所需订阅。", href: "/plans" },
  { title: "复制订阅地址", text: "在个人中心获取专属地址。", href: "/dashboard" },
  { title: "一键导入VPN客户端", text: "将订阅地址导入客户端。", href: "/docs#subscribe" },
  { title: "完成", text: "选择网络通道，开启连接。", href: "/docs#connect" },
];
const countries = [
  ["jp", "日本", "Japan"], ["us", "美国", "United States"], ["ca", "加拿大", "Canada"],
  ["kr", "韩国", "South Korea"], ["in", "印度", "India"], ["de", "德国", "Germany"],
  ["sg", "新加坡", "Singapore"], ["nl", "荷兰", "Netherlands"], ["gb", "英国", "United Kingdom"],
];

function ConnectionStepIcon({ step }: { step: number }) {
  const shapes = [
    <path key="download" d="M12 3v11m-4-4 4 4 4-4M4 15v5h16v-5" />,
    <g key="package"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h4" /></g>,
    <g key="copy"><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" /></g>,
    <g key="import"><path d="M13 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6M3 12h12m-4-4 4 4-4 4" /></g>,
    <g key="complete"><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></g>,
  ];
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[step]}</svg>;
}

export default function HomePage() {
  return <main className="home-page">
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy">
        <div className="eyebrow">YXSTAR MAITONG VPN <span className="eyebrow-dot" /></div>
        <h1>稳定不限速，<br /><span className="gradient-text">多通道链接</span><br />自由切换</h1>
        <p className="hero-subtitle">跨网无国界，分享即可获得免费试用7天</p>
        <div className="hero-client"><img src="/images/clash-verge.png" alt="Clash Verge 猫图标" width="42" height="42" /><div><strong>Clash Verge</strong><span>订阅导入，轻松连接</span></div><span className="client-check" aria-hidden="true">✓</span></div>
        <div className="hero-buttons"><Link className="btn btn-primary" href="/free">免费7天试用 <span aria-hidden="true">↗</span></Link><Link className="btn btn-outline-light" href="/plans">查看订阅套餐 <span aria-hidden="true">→</span></Link><Link className="btn btn-outline-light" href="/docs">使用教程 <span aria-hidden="true">→</span></Link></div>
        <div className="hero-platforms"><span>Windows</span><span>macOS</span><span>Linux</span><span>Android</span><span>iOS</span></div>
      </div>
      <DeviceNetwork />
    </div></section>
    <section className="section container connection-section" aria-labelledby="steps-title">
      <div className="section-heading"><span className="section-kicker">GET CONNECTED</span><h2 id="steps-title">无限畅链接步骤</h2><p>从下载到连接，五步轻松开启。</p></div>
      <ol className="connection-steps">{steps.map((step, index) => <li key={step.title}>
        <Link href={step.href} className="connection-step"><div className="step-top"><span className="step-icon"><ConnectionStepIcon step={index} /></span><span className="step-index" aria-hidden="true">0{index + 1}</span></div><h3>{step.title}</h3><p>{step.text}</p><span className="step-link-label">{index === steps.length - 1 ? "开启连接" : "前往操作"}<span aria-hidden="true">↗</span></span></Link>
      </li>)}</ol>
    </section>
    <section className="section section-muted channel-section" aria-labelledby="channels-title"><div className="container">
      <div className="section-heading"><span className="section-kicker">GLOBAL NETWORK</span><h2 id="channels-title">支持网络通道</h2><p>多国家网络通道，一个账号自由选择。</p></div>
      <ul className="country-grid">{countries.map(([code, name, english]) => <li className="country-card" key={code}><img src={`/flags/${code}.svg`} alt={`${name}国旗`} width="56" height="42" loading="lazy" /><div><h3>{name}</h3><span>{english}</span></div><span className="country-arrow" aria-hidden="true">↗</span></li>)}</ul>
      <p className="channel-note">可用通道与设备数量以所选套餐和客户端实际展示为准。</p>
    </div></section>
    <section className="section container cta-section"><div><span className="section-kicker">ONE ACCOUNT. MORE POSSIBILITIES.</span><h2>一键扫码多终端使用<span className="cta-devices">（电脑、手机端）</span></h2><p>宇星脉通VPN，让连接随你而行。</p></div><Link href="/free" className="btn btn-primary">开始7天免费体验 <span aria-hidden="true">→</span></Link></section>
  </main>;
}
