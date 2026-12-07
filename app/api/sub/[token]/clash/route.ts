import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { tokenHash } from "@/lib/auth";
import { yamlScalar } from "@/lib/rules";
export const runtime = "nodejs";
type Node = {name:string;country:string;server:string;port:number;protocol:string;upstream_username:string|null;upstream_password:string|null};
export async function GET(_req:Request,{params}:{params:Promise<{token:string}>}){
  const {token}=await params;
  if(!/^[A-Za-z0-9_-]{35,80}$/.test(token))return new NextResponse("Invalid subscription token",{status:401});
  try{
    const owner=await rows<{id:number}>("SELECT u.id FROM vpn_subscription_tokens t JOIN vpn_users u ON u.id=t.user_id WHERE t.token_hash=? AND t.revoked_at IS NULL AND u.status='active'",[tokenHash(token)]);
    if(!owner[0])return new NextResponse("Subscription not found",{status:404});
    const current=await rows<{base_bytes:number;inherited_bytes:number;used_bytes:number;expires_at:string}>("SELECT base_bytes,inherited_bytes,used_bytes,expires_at FROM vpn_subscriptions WHERE user_id=? AND status='active' AND expires_at>UTC_TIMESTAMP(3) AND used_bytes<base_bytes+inherited_bytes ORDER BY id LIMIT 1",[owner[0].id]);
    if(!current[0])return new NextResponse("No active entitlement",{status:403});
    const nodes=await rows<Node>("SELECT name,country,server,port,protocol,upstream_username,upstream_password FROM vpn_nodes WHERE enabled=1 ORDER BY sort_order,id LIMIT 200");
    if(!nodes.length)return new NextResponse("No provisioned node available",{status:503});
    const names=nodes.map(n=>n.name);
    const doc=[
      "mode: rule",
      "mixed-port: 7890",
      "allow-lan: false",
      "proxies:",
      ...nodes.flatMap(n=>{
        const lines=["  - name: "+yamlScalar(n.name),"    type: "+n.protocol,"    server: "+yamlScalar(n.server),"    port: "+Number(n.port)];
        if(n.upstream_username)lines.push("    username: "+yamlScalar(n.upstream_username));
        if(n.upstream_password)lines.push("    password: "+yamlScalar(n.upstream_password));
        return lines;
      }),
      "proxy-groups:",
      "  - name: AutoSelect",
      "    type: select",
      "    proxies:",
      ...names.map(n=>"      - "+yamlScalar(n)),
      "rules:",
      "  - MATCH,AutoSelect"
    ].join("\n")+"\n";
    const allowance=current[0].base_bytes+current[0].inherited_bytes;
    const expires=Math.floor(new Date(current[0].expires_at.replace(" ","T")+"Z").getTime()/1000);
    return new NextResponse(doc,{status:200,headers:{"Content-Type":"text/yaml; charset=utf-8","Cache-Control":"private, no-store","Content-Disposition":"attachment; filename=YXStar-Clash.yaml","subscription-userinfo":"upload=0; download="+current[0].used_bytes+"; total="+allowance+"; expire="+expires,"X-Content-Type-Options":"nosniff"}});
  }catch(error){
    console.error("subscription read failed",(error as {code?:string})?.code||"UNKNOWN");
    return new NextResponse("Subscription temporarily unavailable",{status:503});
  }
}
