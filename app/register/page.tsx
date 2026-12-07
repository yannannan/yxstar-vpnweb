import { AuthView } from "@/components/portal-client";
export const metadata={title:"创建账户",robots:{index:false,follow:false}};
export default function Page(){return <main className="auth-page"><AuthView mode="register"/></main>;}
