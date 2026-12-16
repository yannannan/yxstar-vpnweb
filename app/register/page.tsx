import { redirect } from "next/navigation";
import { legacyLoginTarget } from "@/lib/login-entry";
export const metadata={title:"账户登录 / 注册",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{ref?:string|string[]}>}){const query=await searchParams;redirect(legacyLoginTarget(query.ref));}
