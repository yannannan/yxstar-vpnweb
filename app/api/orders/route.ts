import { NextResponse } from "next/server";
import { rows } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ApiError,input,sameOrigin,respondError,privateHeaders } from "@/lib/http";
import { createOrder } from "@/lib/orders";
export const runtime = "nodejs";
export async function GET(req:Request){
  try{
    const u=await requireUser(req),id=new URL(req.url).searchParams.get('orderId');
    if(id){
      const [order]=await rows<{id:string;amount_cents:number;status:string;plan_name:string;wechat_image:string|null;alipay_image:string|null}>("SELECT o.id,o.amount_cents,o.status,COALESCE(d.plan_name,p.name) AS plan_name,d.wechat_image,d.alipay_image FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id LEFT JOIN vpn_cash_order_details d ON d.order_id=o.id WHERE o.id=? AND o.user_id=? AND o.payment_method='manual'",[id,u.id]);
      if(!order)throw new ApiError(404,'现金订单不存在');
      const {wechat_image,alipay_image,...publicOrder}=order;
      const qrs=order.status==='pending'?[{type:'wechat',image_url:wechat_image},{type:'alipay',image_url:alipay_image}].filter(q=>q.image_url):[];
      return NextResponse.json({order:publicOrder,qrs},{headers:privateHeaders});
    }
    const orders=await rows("SELECT o.id,o.amount_cents,o.status,o.payment_method,o.created_at,o.paid_at,p.name AS plan_name FROM vpn_orders o JOIN vpn_plans p ON p.id=o.plan_id WHERE o.user_id=? ORDER BY o.created_at DESC LIMIT 50",[u.id]);
    return NextResponse.json({orders},{headers:privateHeaders});
  }catch(e){return respondError(e);}
}
export async function POST(req:Request){
  try{
    sameOrigin(req);const u=await requireUser(req),body=await input(req),planId=Number(body.planId);
    if(body.paymentMethod==='points')throw new ApiError(410,'VPN套餐已改为人民币付款，不再支持积分兑换');
    if(!Number.isSafeInteger(planId)||planId<=0)throw new ApiError(400,"请选择套餐");
    if(body.paymentMethod&&body.paymentMethod!=='manual')throw new ApiError(400,'支付方式无效');
    const orderId=await createOrder(u.id,planId,String(body.requestId||''),Number(body.expectedPriceCents));
    return NextResponse.json({ok:true,orderId,message:"订单已创建，请按订单金额扫码付款，管理员核验实际到账后开通。"},{status:201,headers:privateHeaders});
  }catch(e){return respondError(e);}
}
