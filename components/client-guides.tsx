import Link from "next/link";

export function ClientGuides() {
  return <section className="panel client-guides" id="clients" aria-labelledby="clients-title">
    <span className="section-kicker">VPN CLIENTS</span><h2 id="clients-title">下载客户端与使用教程</h2><p>选择适合设备的客户端，使用个人中心生成的订阅地址导入。</p>
    <div className="client-guide-grid">
      <article className="client-guide" id="clash-verge">
        <div className="client-guide-heading"><img src="/images/clash-verge.png" alt="Clash Verge 猫图标" width="48" height="48" /><div><h3>Clash Verge 使用教程</h3><p>Windows · macOS · Linux</p></div></div>
        <ol><li>从官方发布页下载并安装适合设备的 Clash Verge Rev。</li><li>在宇星脉通VPN个人中心生成并复制订阅地址。</li><li>在客户端的订阅页面粘贴地址并导入，选中配置后开启系统代理，再选择网络通道。</li></ol>
        <div className="button-row"><a className="btn btn-primary" href="https://github.com/clash-verge-rev/clash-verge-rev/releases" target="_blank" rel="noreferrer">Clash Verge 官方下载 ↗</a><Link className="btn btn-outline" href="/dashboard">获取订阅地址 →</Link></div>
      </article>
      <article className="client-guide" id="hiddify">
        <div className="client-guide-heading"><img className="client-icon-hiddify" src="/images/hiddify.svg" alt="Hiddify 图标" width="48" height="48" /><div><h3>Hiddify 使用教程</h3><p>Windows · macOS · Linux · Android · iOS</p></div></div>
        <ol><li>从官方发布页或安装指南选择对应设备的 Hiddify 客户端。</li><li>在宇星脉通VPN个人中心生成并复制订阅地址。</li><li>打开 Hiddify，点击“＋”添加配置，选择从剪贴板导入；也可手动粘贴 URL 添加，然后点击连接。</li></ol>
        <div className="button-row"><a className="btn btn-primary" href="https://github.com/hiddify/hiddify-app/releases" target="_blank" rel="noreferrer">Hiddify 官方下载 ↗</a><Link className="btn btn-outline" href="/dashboard">获取订阅地址 →</Link></div>
        <p className="client-guide-source"><a href="https://hiddify.com/app/How-to-install-Hiddify-app/" target="_blank" rel="noreferrer">官方安装指南 ↗</a><a href="https://hiddify.com/app/How-to-use-Hiddify-app/" target="_blank" rel="noreferrer">官方使用说明 ↗</a></p>
      </article>
    </div>
  </section>;
}
