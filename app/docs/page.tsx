import Link from "next/link";
import { ClientGuides } from "@/components/client-guides";
import { DocsNavigation } from "@/components/docs-navigation";
import { getTutorialSelection, tutorialClients, tutorialHref, tutorialPlatforms } from "@/lib/tutorials";

export const metadata = { title: "使用教程" };

export default async function Page({ searchParams }: { searchParams: Promise<{ platform?: string | string[]; client?: string | string[] }> }) {
  const query = await searchParams;
  const { platform, client } = getTutorialSelection(query.platform, query.client);
  const groups = tutorialPlatforms.map(item => ({ id: item.id, name: item.menu, href: tutorialHref(item.id), children: item.clients.map(id => ({ id, name: tutorialClients[id].name, href: tutorialHref(item.id, id) })) }));

  return <main className="page-surface docs-page"><div className="docs-shell">
    <DocsNavigation groups={groups} platform={platform.id} client={client} />
    <div className="docs-main" id="tutorial">
      <header className="docs-intro"><nav className="docs-breadcrumbs" aria-label="教程当前位置"><Link href="/docs">使用教程</Link><span aria-hidden="true">/</span><Link href={tutorialHref(platform.id)}>{platform.name}</Link>{client && <><span aria-hidden="true">/</span><span>{tutorialClients[client].name}</span></>}</nav><span className="section-kicker">GET CONNECTED</span><h1>{client ? platform.name + " · " + tutorialClients[client].name + "教程" : platform.name + "使用教程"}</h1><p>{platform.intro}</p></header>
      <div id="connect" className="docs-anchor"><ClientGuides platform={platform} client={client} /></div>
      <section className="docs-common" aria-labelledby="account-guide-title"><div className="docs-section-heading"><h2 id="account-guide-title">账户与订阅准备</h2><p>使用宇星商城账户登录，套餐开通后即可获取订阅。</p></div><div className="docs-preparation">
        <section><span>01</span><h3>登录账户</h3><p>通过宇星商城完成手机号验证，授权后自动返回畅游 VPN。</p><Link href="/register">前往登录 / 注册 →</Link></section>
        <section><span>02</span><h3>开通套餐</h3><p>选择所需套餐并提交订单，付款经管理员核验后开通。</p><Link href="/plans">查看订阅套餐 →</Link></section>
        <section id="subscribe"><span>03</span><h3>复制订阅地址</h3><p>在个人中心生成并复制专属链接。重新生成后，旧地址会立即失效。</p><Link href="/dashboard">获取订阅地址 →</Link></section>
      </div></section>
      <section className="docs-shared-points" id="shared-points"><span className="section-kicker">SHARED ACCOUNT</span><h2>宇星商城共享积分说明</h2><p>畅游 VPN 与宇星商城共用账户、充值体系、积分余额和流水。在任一站点充值，两站均可使用；消费会同步扣减共享余额。</p><p>VPN 设有独立的充值页面与套餐展示。积分兑换价格以后台配置为准，不自动按人民币金额换算。充值经管理员核验实际收款后到账，已有商城积分无需迁移或重复充值。</p><div className="docs-inline-links"><Link href="/points">VPN 充值与共享积分 →</Link><a href={new URL(process.env.MALL_ORIGIN || "https://www.yxstar.shop").origin + "/points"} target="_blank" rel="noopener noreferrer">到宇星商城查看积分 ↗</a></div></section>
      <p className="docs-security-note">订阅地址是个人访问凭据，请勿公开分享。实际可用节点、协议和流量以所选套餐及客户端展示为准。</p>
    </div>
  </div></main>;
}
