import { NextResponse } from "next/server";
import { transaction,rows,execute } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError,sameOrigin,respondError } from "@/lib/http";
import { syncUser } from "@/lib/subscriptions";
export const runtime="nodejs";
export async function POST(req:Request){
  try{
    sameOrigin(req);
    if(process.env.ENABLE_FREE_TRIAL!=="true")throw new ApiError(503,"免费试用暂未开放");
    const user=await requireUser(req);
    await transaction(async c=>{
      const record=await rows<{trial_claimed:number}>("SELECT trial_claimed FROM vpn_users WHERE id=? FOR UPDATE",[user.id],c);
      if(!record[0] || record[0].trial_claimed)throw new ApiError(409,"已经领取过试用");
      const plan=await rows<{id:number}>("SELECT id FROM vpn_plans WHERE slug='trial' AND is_trial=1 AND active=1",[ ],c);
      if(!plan[0])throw new ApiError(503,"试用套餐尚未配置");
      await execute("UPDATE vpn_users SET trial_claimed=1 WHERE id=?",[user.id],c);
      await execute("INSERT INTO vpn_subscriptions(user_id,plan_id,duration_days,base_bytes,can_carry) VALUES(?,?,1,1073741824,0)",[user.id,plan[0].id],c);
      await syncUser(c,user.id);
    });
    return NextResponse.json({ok:true});
  }catch(e){return respondError(e);}
}
