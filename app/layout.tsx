import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "宇星 VPN · 安全连接订阅服务", template: "%s | 宇星 VPN" },
  description: "宇星 VPN 订阅服务平台：套餐、订阅、流量额度、邀请权益和多端配置。服务可用性以实际开通为准。",
  robots: { index: true, follow: true }
};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="zh-CN"><body><div className="site-shell">
    <header className="site-header"><div className="container nav-inner">
      <Link href="/" className="brand"><span className="brand-icon">✦</span><span>宇星<span className="brand-accent">VPN</span><small>YXSTAR CONNECT</small></span></Link>
      <nav className="nav-links" aria-label="主导航"><Link href="/plans">订阅套餐</Link><Link href="/free">免费体验</Link><Link href="/docs">使用教程</Link><Link href="/invite">邀请返佣</Link><Link href="/points">共享积分充值</Link><Link href="/dashboard">会员中心</Link></nav>
      <Link className="nav-cta" href="/login">登录 / 注册 <span aria-hidden>↗</span></Link>
    </div></header>
    {children}
    <footer className="site-footer"><div className="container foot-grid">
      <div><div className="foot-brand">✦ 宇星 VPN</div><p>面向多设备的网络连接订阅管理平台。<br/>连接服务须在具有合法授权的区域与线路上运营。</p></div>
      <div><strong>产品服务</strong><Link href="/plans">订阅套餐</Link><Link href="/dashboard">会员管理</Link><Link href="/invite">推广权益</Link></div>
      <div><strong>帮助支持</strong><Link href="/docs">客户端下载与配置</Link><Link href="/terms">服务条款</Link><Link href="/privacy">隐私政策</Link></div>
      <div><strong>服务状态</strong><p>现阶段为 V1.0 业务 MVP。<br/>订单暂采用人工核验，真实线路由运营方配置。</p></div>
    </div><div className="container copyright">© 2026 宇星 VPN · YXStar VPN Web · 订阅管理服务</div></footer>
  </div></body></html>;
}
