import { FreeTrial } from "@/components/free-trial";
export const metadata={title:"免费体验"};
export default function Page(){return <main className="page-surface"><div className="container page-intro"><span className="section-kicker">FREE TRIAL</span><h1>免费试用7天，<br className="mobile-break"/>先体验再决定</h1><p>一个账号，多个终端使用。先从免费体验开始，找到适合自己的连接方式。</p></div><div className="container section-slim"><FreeTrial /></div></main>;}
