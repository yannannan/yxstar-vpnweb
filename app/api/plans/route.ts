import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { respondError } from "@/lib/http";
import { publicPlan } from "@/lib/plans";
export const runtime = "nodejs";
export async function GET(){
  try{
    const plans=await rows<Record<string,unknown>>("SELECT * FROM vpn_plans WHERE active=1 AND is_trial=0 ORDER BY sort_order,id");
    let ready:number[]=[];
    try{ready=(await rows<{plan_id:number}>("SELECT DISTINCT q.plan_id FROM vpn_plan_payment_qrs q JOIN vpn_plans p ON p.id=q.plan_id WHERE q.amount_cents=p.price_cents AND q.enabled=1 AND q.image_url<>''")).map(x=>Number(x.plan_id));}catch(e){if((e as {code?:string}).code!=='ER_NO_SUCH_TABLE')throw e;}
    return NextResponse.json({plans:plans.map(p=>({...publicPlan(p),paymentReady:ready.includes(Number(p.id))}))},{headers:{"Cache-Control":"no-store"}});
  }catch(e){return respondError(e);}
}
