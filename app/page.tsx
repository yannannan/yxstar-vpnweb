import Link from "next/link";
export default function HomePage(){
  return <main>
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy"><div className="eyebrow">GLOBAL CONNECTIVITY PLATFORM <span className="eyebrow-dot"/></div>
        <h1>一个账户，<br/>连接<span className="gradient-text">更自由的网络。</span></h1>
        <p>从订阅、流量到线路管理，一站式掌控连接体验。支持标准代理客户端订阅导入，面向 Windows、macOS、Linux 及移动设备逐步完善。</p>
        <div className="hero-buttons"><Link className="btn btn-primary" href="/plans">查看订阅套餐 <span>↗</span></Link><Link className="btn btn-outline-light" href="/docs">了解如何使用 <span>→</span></Link></div>
        <div className="hero-note"><span className="status-dot"/> 当前为业务系统 MVP，实际节点和付款方式以服务开通情况为准</div>
      </div>
      <div className="hero-visual" aria-hidden="true"><div className="orb orb-one"/><div className="orb orb-two"/>
        <div className="network-card"><div className="network-card-top"><span>YXSTAR NETWORK</span><span className="signal"><b/><b/><b/><b/></span></div>
          <div className="globe">✦<span className="globe-ring ring-a"/><span className="globe-ring ring-b"/></div>
          <div className="network-info"><div><small>CONNECTIVITY</small><strong>全球节点 · 自由切换</strong></div><span className="network-pill">按需选择</span></div>
        </div>
        <div className="floating-tag tag-a">◆ 多终端订阅</div><div className="floating-tag tag-b">◉ 流量可视化</div>
      </div></div>
    </section>
    <section className="section container"><div className="section-heading"><span className="section-kicker">WHY YXSTAR</span><h2>让网络订阅，更清晰、更省心</h2><p>真正重要的是可管理的权益、明确的使用状态与稳定的服务交付。</p></div>
      <div className="feature-grid">
        <article className="feature"><span className="feature-icon">◎</span><h3>套餐透明管理</h3><p>按期限、流量额度与设备数量选择，订单与使用记录统一查询。</p></article>
        <article className="feature"><span className="feature-icon">◇</span><h3>订阅一键导入</h3><p>可生成 Clash 格式订阅链接；需由运营方配置已授权可用的代理节点。</p></article>
        <article className="feature"><span className="feature-icon">⇄</span><h3>续费排队生效</h3><p>有效套餐期间购买的新套餐进入队列，前一个周期结束后按顺序启用。</p></article>
        <article className="feature"><span className="feature-icon">↗</span><h3>邀请权益账本</h3><p>记录推荐关系与符合条件的佣金，完整提现结算在后续版本开放。</p></article>
      </div></section>
    <section className="section section-muted"><div className="container"><div className="section-heading"><span className="section-kicker">HOW IT WORKS</span><h2>三个步骤，开始管理你的订阅</h2></div>
      <div className="steps-grid"><article><span className="step-num">01</span><h3>创建账户</h3><p>通过宇星商城账户登录，进入专属会员中心。</p></article><article><span className="step-num">02</span><h3>选择套餐</h3><p>提交订单，等待已核验的购买权益生效。</p></article><article><span className="step-num">03</span><h3>配置客户端</h3><p>当线路开通后，生成订阅地址并导入支持的客户端。</p></article></div>
    </div></section>
    <section className="section container cta-section"><div><span className="section-kicker">GET STARTED</span><h2>把订阅交给一个清晰的控制台。</h2><p>无需反复切换网站，管理套餐、流量与订单。</p></div><Link href="/register" className="btn btn-primary">立即创建账户 <span>→</span></Link></section>
  </main>;
}
