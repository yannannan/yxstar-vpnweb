import Link from "next/link";
import { DeviceNetwork } from "@/components/device-network";
import { ConnectionSteps } from "@/components/connection-steps";
import { tutorialHref } from "@/lib/tutorials";

const countries = [
  ["jp", "日本", "Japan"], ["us", "美国", "United States"], ["ca", "加拿大", "Canada"],
  ["kr", "韩国", "South Korea"], ["in", "印度", "India"], ["de", "德国", "Germany"],
  ["sg", "新加坡", "Singapore"], ["nl", "荷兰", "Netherlands"], ["gb", "英国", "United Kingdom"],
];

export default function HomePage() {
  return <main className="home-page">
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy">
        <div className="eyebrow">CHANGYOU VPN <span className="eyebrow-dot" /></div>
        <h1>稳定不限速，<br /><span className="gradient-text">多通道链接</span>{" "}自由切换</h1>
        <p className="hero-subtitle">跨网无国界，分享即可获得免费试用7天</p>
        <div className="hero-clients" aria-label="客户端使用教程">
          <Link className="hero-client" href={tutorialHref("windows", "clash")} aria-label="Clash Verge 使用教程"><img src="/images/clash-verge.png" alt="Clash Verge 猫图标" width="42" height="42" /><div><strong>Clash Verge</strong><span>查看使用教程</span></div><span className="client-check" aria-hidden="true">↗</span></Link>
          <Link className="hero-client" href={tutorialHref("windows", "hiddify")} aria-label="Hiddify 使用教程"><img className="client-icon-hiddify" src="/images/hiddify.svg" alt="Hiddify 图标" width="42" height="42" /><div><strong>Hiddify</strong><span>查看使用教程</span></div><span className="client-check" aria-hidden="true">↗</span></Link>
        </div>
        <div className="hero-buttons"><Link className="btn btn-primary" href="/free">免费7天试用 <span aria-hidden="true">↗</span></Link><Link className="btn btn-outline-light" href="/plans">查看订阅套餐 <span aria-hidden="true">→</span></Link><Link className="btn btn-outline-light" href="/docs">使用教程 <span aria-hidden="true">→</span></Link></div>
        <div className="hero-platforms"><span>Windows</span><span>macOS</span><span>Linux</span><span>Android</span><span>iOS</span></div>
      </div>
      <DeviceNetwork />
    </div></section>
    <section className="section section-muted channel-section" aria-labelledby="channels-title"><div className="container">
      <div className="section-heading"><span className="section-kicker">GLOBAL NETWORK</span><h2 id="channels-title">VPN支持网络通道</h2><p>多国家网络通道，一个账号自由选择。</p></div>
      <ul className="country-grid">{countries.map(([code, name, english]) => <li className="country-card" key={code}><img src={`/flags/${code}.svg`} alt={`${name}国旗`} width="56" height="42" loading="lazy" /><div><h3>{name}</h3><span>{english}</span></div><span className="country-arrow" aria-hidden="true">↗</span></li>)}</ul>
      <div className="channel-summary">
        <span className="channel-badge">支持20-50个链接通道</span>
        <p className="channel-note">支持20-50个链接通道切换，实际可用通道以实际套餐客户端为准</p>
      </div>
    </div></section>
    <ConnectionSteps />
    <section className="section container cta-section"><div><span className="section-kicker">ONE ACCOUNT. MORE POSSIBILITIES.</span><h2>一键扫码多终端使用<span className="cta-devices">（电脑、手机端）</span></h2><p>畅游VPN，让连接随你而行。</p></div><Link href="/free" className="btn btn-primary">开始7天免费体验 <span aria-hidden="true">→</span></Link></section>
  </main>;
}
