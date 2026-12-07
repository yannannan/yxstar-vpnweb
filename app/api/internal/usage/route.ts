import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { rows,execute,transaction } from "@/lib/db";
import { ApiError,input,respondError } from "@/lib/http";
import { syncUser } from "@/lib/subscriptions";
export const runtime="nodejs";
export async function POST(req:Request){
  try{
    const configured=process.env.VPN_USAGE_INGEST_KEY||"";
    const provided=req.headers.get("x-service-key")||"";
    if(configured.length<32||provided.length!==configured.length||!timingSafeEqual(Buffer.from(configured),Buffer.from(provided))) throw new ApiError(401,"Unauthorized");
    const b=await input(req),userId=Number(b.userId),delta=Number(b.bytes),event=typeof b.eventId==="string"?b.eventId:"",node=Number(b.nodeId);
    if(!Number.isSafeInteger(userId)||userId<=0||!Number.isSafeInteger(delta)||delta<=0||delta>1e12||
       !/^[a-zA-Z0-9._:-]{8,120}$/.test(event)||!Number.isSafeInteger(node)||node<=0)throw new ApiError(400,"usage event invalid");
    const result=await transaction(async c=>{
      const user=await rows<{id:number}>("SELECT id FROM vpn_users WHERE id=? FOR UPDATE",[userId],c);
      if(!user[0])throw new ApiError(404,"user not found");
      const existing=await rows<{event_id:string}>("SELECT event_id FROM vpn_usage_events WHERE event_id=?",[event],c);
      if(existing[0])return {duplicate:true};
      const subs=await rows<{id:number}>("SELECT id FROM vpn_subscriptions WHERE user_id=? AND status='active' FOR UPDATE",[userId],c);
      if(!subs[0])throw new ApiError(409,"no active subscription");
      const live=await rows<{id:number}>("SELECT id FROM vpn_nodes WHERE id=? AND enabled=1",[node],c);
      if(!live[0])throw new ApiError(400,"node not enabled");
      await execute("INSERT INTO vpn_usage_events(event_id,subscription_id,node_id,delta_bytes) VALUES(?,?,?,?)",[event,subs[0].id,node,delta],c);
      await execute("UPDATE vpn_subscriptions SET used_bytes=used_bytes+? WHERE id=?",[delta,subs[0].id],c);
      await syncUser(c,userId);
      return {duplicate:false};
    });
    return NextResponse.json({ok:true,...result});
  }catch(e){return respondError(e);}
}
