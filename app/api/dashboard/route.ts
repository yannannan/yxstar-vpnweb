import { NextResponse } from "next/server";
import { rows, execute } from "@/lib/db";
import { requireUser, makeToken, tokenHash } from "@/lib/auth";
import { input, sameOrigin, ApiError, respondError,privateHeaders } from "@/lib/http";
import { pointsBalance } from "@/lib/mall-points";
export const runtime = "nodejs";
export async function GET(req:Request){
  try{
    const user=await requireUser(req);
    const subs=await rows("SELECT s.id,s.status,s.base_bytes,s.inherited_bytes,s.used_bytes,s.starts_at,s.expires_at,p.name AS plan_name FROM vpn_subscriptions s JOIN vpn_plans p ON p.id=s.plan_id WHERE s.user_id=? ORDER BY s.id DESC LIMIT 30",[user.id]);
    const orders=await rows("SELECT o.id,o.amount_cents,o.status,o.created_at,p.name AS plan_name FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 20",[user.id]);
    const tokens=await rows<{token_hash:string}>("SELECT token_hash FROM vpn_subscription_tokens WHERE user_id=? AND revoked_at IS NULL",[user.id]);
    const referral=await rows<{total:string;accrued:string}>("SELECT COUNT(*) AS total,COALESCE(SUM(commission_cents),0) AS accrued FROM vpn_referral_credits WHERE referrer_id=? AND status IN ('accrued','approved','paid')",[user.id]);
    return NextResponse.json({pointsBalance:await pointsBalance(user.id).catch(()=>null),user:{id:Number(user.id),phone:user.phone,email:user.email,role:user.role,referralCode:user.referral_code,trialClaimed:!!user.trial_claimed},subs,orders,tokenIssued:!!tokens[0],referral:referral[0]},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
export async function POST(req:Request) {
  try{
    sameOrigin(req);
    const u=await requireUser(req),body=await input(req);
    if(body.action!=="rotate-subscription")throw new ApiError(400,"不支持的操作");
    const raw=makeToken(), hash=tokenHash(raw);
    await execute("INSERT INTO vpn_subscription_tokens(token_hash,user_id,revoked_at) VALUES(?,?,NULL) ON DUPLICATE KEY UPDATE token_hash=VALUES(token_hash),created_at=UTC_TIMESTAMP(3),revoked_at=NULL",[hash,u.id]);
    const origin=process.env.APP_ORIGIN||new URL(req.url).origin;
    return NextResponse.json({ok:true,url:origin+"/api/sub/"+raw+"/clash",notice:"只显示这一次。重新生成会立即让旧订阅链接失效，请妥善保管。"},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
