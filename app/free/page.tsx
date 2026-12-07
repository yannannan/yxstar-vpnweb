import Link from "next/link";
export const metadata={title:"免费体验"};
export default function Page(){return <main className="page-surface"><div className="container page-intro"><span className="section-kicker">FREE TRIAL</span><h1>先体验，再决定</h1><p>服务设计支持免费试用，但正式启用前需要完成滥用防护、邮箱验证与实际线路验收。</p></div><section className="container section-slim"><div className="panel narrow"><span className="tag">尚未开放</span><h2>1 GiB / 1小时试用机制</h2><p>已预留单账户一次性的试用资格与额度处理规则。默认关闭，运营方确认服务合规与风控准备充分后才可启用。</p><Link className="btn btn-primary" href="/plans">先查看正式套餐 →</Link></div></section></main>;}
