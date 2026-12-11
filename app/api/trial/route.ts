import { NextResponse } from "next/server";
import { transaction,rows,execute,utc,plusDays } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError,sameOrigin,respondError,privateHeaders } from "@/lib/http";
import { TRIAL_DAYS,DEFAULT_TRIAL_BYTES } from "@/lib/trial";
export const runtime="nodejs";
export async function GET(){
  try{
    if(process.env.ENABLE_FREE_TRIAL!=="true")return NextResponse.json({enabled:false,durationDays:TRIAL_DAYS,trafficBytes:DEFAULT_TRIAL_BYTES},{headers:privateHeaders});
    const plans=await rows<{active:number;traffic_bytes:number}>("SELECT active,traffic_bytes FROM vpn_plans WHERE slug='trial' AND is_trial=1");
    return NextResponse.json({enabled:!!plans[0]?.active,durationDays:TRIAL_DAYS,trafficBytes:Number(plans[0]?.traffic_bytes??DEFAULT_TRIAL_BYTES)},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
export async function POST(req:Request){
  try{
    sameOrigin(req);
    if(process.env.ENABLE_FREE_TRIAL!=="true")throw new ApiError(503,"免费试用暂未开放");
    const user=await requireUser(req);
    await transaction(async c=>{
      const active=await rows("SELECT id FROM users WHERE id=? AND status='active' FOR UPDATE",[user.id],c);
      if(!active[0])throw new ApiError(401,"商城账户已停用");
      const record=await rows<{trial_claimed:number}>("SELECT trial_claimed FROM vpn_user_profiles WHERE user_id=? FOR UPDATE",[user.id],c);
      if(!record[0] || record[0].trial_claimed)throw new ApiError(409,"已经领取过试用");
      const plan=await rows<{id:number;traffic_bytes:number}>("SELECT id,traffic_bytes FROM vpn_plans WHERE slug='trial' AND is_trial=1 AND active=1 FOR UPDATE",[ ],c);
      if(!plan[0])throw new ApiError(503,"试用套餐尚未配置");
      const existing=await rows<{id:number}>("SELECT id FROM vpn_subscriptions WHERE user_id=? AND status IN ('active','queued') FOR UPDATE",[user.id],c);
      if(existing.length) throw new ApiError(409,"请先使用现有套餐，再申请试用资格");
      const now=new Date(),end=plusDays(now,TRIAL_DAYS);
      await execute("UPDATE vpn_user_profiles SET trial_claimed=1 WHERE user_id=?",[user.id],c);
      await execute("INSERT INTO vpn_subscriptions(user_id,plan_id,status,duration_days,base_bytes,can_carry,starts_at,expires_at) VALUES(?,?,'active',?,?,0,?,?)",[user.id,plan[0].id,TRIAL_DAYS,plan[0].traffic_bytes,utc(now),utc(end)],c);
    });
    return NextResponse.json({ok:true,durationDays:TRIAL_DAYS},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
