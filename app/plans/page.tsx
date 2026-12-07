import { PlansView } from "@/components/portal-client";
export const metadata={title:"订阅套餐"};
export default function PlansPage(){return <main className="page-surface"><div className="container page-intro"><span className="section-kicker">SUBSCRIPTION PLANS</span><h1>找到适合你的连接计划</h1><p>套餐价格与权益以平台后台实际配置为准；付款暂由管理员人工核验。</p></div><PlansView/></main>;}
