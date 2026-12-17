import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import './account.css';
import { AuthModalProvider } from "@/components/auth-modal";
import { AccountControl } from '@/components/account-control';
import { SiteFrame } from '@/components/site-frame';
export const metadata: Metadata = {
  title: { default: "畅游VPN · 稳定加速，多终端连接", template: "%s | 畅游VPN" },
  description: "畅游VPN：免费试用7天，一个账号，多个终端使用。支持 Windows、macOS、Linux、Android 与 iOS，多国家网络通道自由选择。",
  icons: { icon: "/favicon.ico" },
  robots: { index: true, follow: true }
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  const header = <header className="site-header"><div className="container nav-inner">
      <Link href="/" className="brand" aria-label="畅游 VPN 首页"><span className="brand-icon" aria-hidden="true">✦</span><span>畅游{" "}<span className="brand-accent">VPN</span><small>CHANGYOU VPN</small></span></Link>
      <nav className="nav-links" aria-label="主导航"><Link href="/">首页</Link><a href="https://www.yxstar.shop" target="_blank" rel="noopener noreferrer">宇星脉通</a><Link href="/free">免费7天试用</Link><Link href="/plans">订阅套餐</Link><Link href="/docs">使用教程</Link></nav>
      <AccountControl/>
    </div></header>;
  const footer = <footer className="site-footer"><div className="container foot-grid">
      <div><div className="foot-brand">✦ 畅游VPN</div><p>一个账号，连接你的每一台设备。<br />Windows · macOS · Linux · Android · iOS</p></div>
      <div><strong>产品服务</strong><Link href="/free">免费7天试用</Link><Link href="/plans">订阅套餐</Link><Link href="/dashboard">个人中心</Link></div>
      <div><strong>帮助支持</strong><Link href="/docs">使用教程</Link><Link href="/terms">服务条款</Link><Link href="/privacy">隐私政策</Link></div>
      <div><strong><a className="footer-account-link" href="https://www.yxstar.shop" target="_blank" rel="noopener noreferrer">宇星脉通数字服务中心</a></strong><p>畅游 VPN 与宇星脉通数字服务中心账号互通，您可使用 VPN 账号登录数字服务中心，体验更多数字服务。</p><a href="https://www.yxstar.shop" target="_blank" rel="noopener noreferrer">前往宇星脉通数字服务中心 →</a></div>
    </div><div className="container copyright">© 2026 畅游VPN · Changyou VPN</div></footer>;
  return <html lang="zh-CN"><body><AuthModalProvider><SiteFrame header={header} footer={footer}>{children}</SiteFrame></AuthModalProvider></body></html>;
}
