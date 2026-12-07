import Link from "next/link";
export const metadata={title:"使用教程"};
export default function Page(){return <main className="page-surface"><div className="container page-intro"><span className="section-kicker">GETTING STARTED</span><h1>连接与订阅使用指南</h1><p>以下为标准配置流程。具体可用协议、节点和客户端以运营方实际供应的服务为准。</p></div><div className="container section-slim"><div className="docs-grid">
  <section className="panel"><span className="step-num">01</span><h2>注册 / 登录</h2><p>使用邮箱创建账户并进入会员中心。请使用独立的强密码。</p><Link href="/register">前往注册 →</Link></section>
  <section className="panel"><span className="step-num">02</span><h2>购买并开通</h2><p>选择套餐并创建订单。V1.0 暂无真实自动支付接口，仅在管理员核实付款后启用；不要向未经核实的账户转账。</p><Link href="/plans">查看套餐 →</Link></section>
  <section className="panel"><span className="step-num">03</span><h2>复制订阅链接</h2><p>用户中心点击“生成/更换链接”，复制仅展示一次的专属链接。重新生成后旧链接立即失效。</p><Link href="/dashboard">前往会员中心 →</Link></section>
  <section className="panel"><span className="step-num">04</span><h2>导入 Clash 兼容客户端</h2><p>在支持标准 Clash YAML 订阅的客户端选择“从 URL 导入”。当前后端仅输出经过管理员启用的 HTTP/SOCKS5 代理节点；Reality、Hysteria2、TUN 客户端支持仍待扩展。</p></section>
</div><div className="note-panel"><strong>安全提醒</strong><p>订阅 URL 相当于访问凭据，请勿公开分享。当前项目不自带服务器、不自带可用公网 IP，也不包含可访问的付费网络服务。</p></div></div></main>;}
