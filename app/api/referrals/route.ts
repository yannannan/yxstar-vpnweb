import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { rows } from "@/lib/db";
import { respondError,privateHeaders } from "@/lib/http";
export const runtime="nodejs";
export async function GET(req:Request){
  try{
    const user=await requireUser(req);
    const credits=await rows("SELECT c.commission_cents,c.commission_bps,c.status,c.created_at,o.amount_cents FROM vpn_referral_credits c JOIN vpn_orders o ON o.id=c.order_id WHERE c.referrer_id=? ORDER BY c.id DESC LIMIT 100",[user.id]);
    const invited=await rows<{count:string}>("SELECT COUNT(*) AS count FROM vpn_user_profiles WHERE referred_by=?",[user.id]);
    return NextResponse.json({code:user.referral_code,inviteUrl:(process.env.APP_ORIGIN||new URL(req.url).origin)+"/register?ref="+encodeURIComponent(user.referral_code),invited:invited[0]?.count||"0",credits,notice:"返佣仅为累计账务，自动结算/提现尚未开放。"},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
