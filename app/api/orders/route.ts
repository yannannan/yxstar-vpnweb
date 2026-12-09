import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError,input,sameOrigin,respondError,privateHeaders } from "@/lib/http";
import { createOrder,redeemPlan } from "@/lib/orders";
export const runtime = "nodejs";
export async function GET(req:Request){
  try{
    const u=await requireUser(req);
    const orders=await rows("SELECT o.id,o.amount_cents,o.status,o.payment_method,o.created_at,o.paid_at,p.name AS plan_name FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 50",[u.id]);
    return NextResponse.json({orders},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
export async function POST(req:Request){
  try{
    sameOrigin(req);
    const u=await requireUser(req);
    const body=await input(req),planId=Number(body.planId);
    if(!Number.isSafeInteger(planId)||planId<=0)throw new ApiError(400,"请选择套餐");
    if(body.paymentMethod==='points'){
      const result=await redeemPlan(u.id,planId,String(body.requestId||''),Number(body.expectedPoints));
      return NextResponse.json({ok:true,...result,message:'积分兑换成功，套餐已生效或进入队列。'},{headers:privateHeaders});
    }
    if(body.paymentMethod && body.paymentMethod!=='manual')throw new ApiError(400,'支付方式无效');
    const orderId=await createOrder(u.id,planId);
    return NextResponse.json({ok:true,orderId,message:"订单已创建，等待管理员核验付款后开通；当前版本未接入自动支付网关。"},{status:201,headers:privateHeaders});
  }catch(e){return respondError(e);}
}
