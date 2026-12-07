import { AuthView } from "@/components/portal-client";
export const metadata={title:"账户登录",robots:{index:false,follow:false}};
export default function Page(){return <main className="auth-page"><AuthView mode="login"/></main>;}
