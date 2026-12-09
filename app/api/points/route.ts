import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { rows,execute,transaction } from '@/lib/db';
import { pointsBalance,lockMallUser } from '@/lib/mall-points';
import { sameOrigin,input,ApiError,respondError,privateHeaders } from '@/lib/http';
export async function GET(request:Request) {
  try {
    const user=await requireUser(request),id=new URL(request.url).searchParams.get('orderId');
    if(id){
      const orders=await rows<{id:string;product_id:number;amount:number;status:string;points_amount:number;name:string}>("SELECT o.id,o.product_id,o.amount,o.status,o.points_amount,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.id=? AND o.user_id=? AND o.points_channel='vpn' AND p.product_type='points'",[id,user.id]);
      if(!orders[0])throw new ApiError(404,'充值订单不存在');
      const qrs=await rows("SELECT type,image_url FROM payment_qrs WHERE product_id=? AND amount=? AND status='active' AND image_url IS NOT NULL AND image_url<>'' ORDER BY id DESC",[orders[0].product_id,orders[0].amount]);
      return NextResponse.json({order:orders[0],qrs},{headers:privateHeaders});
    }
    const packages=await rows("SELECT p.id,p.name,p.price,p.points_amount,p.description FROM products p WHERE p.product_type='points' AND p.points_channel='vpn' AND p.status='active' AND EXISTS(SELECT 1 FROM payment_qrs q WHERE q.product_id=p.id AND q.amount=p.price AND q.status='active' AND q.image_url IS NOT NULL AND q.image_url<>'') ORDER BY p.sort_order,p.id");
    const ledger=await rows('SELECT kind,delta,balance_after,order_id,created_at FROM points_ledger WHERE user_id=? ORDER BY created_at DESC,operation_id DESC LIMIT 30',[user.id]);
    const orders=await rows("SELECT o.id,o.amount,o.status,o.points_amount,o.created_at,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? AND o.points_channel='vpn' AND p.product_type='points' ORDER BY o.created_at DESC LIMIT 20",[user.id]);
    return NextResponse.json({balance:await pointsBalance(user.id),packages,ledger,orders,mallPointsUrl:mallPointsUrl()},{headers:privateHeaders});
  }catch(error){return respondError(error);}
}
function mallPointsUrl(){const url=new URL(process.env.MALL_ORIGIN||'https://www.yxstar.shop');return url.origin+'/points';}
export async function POST(request:Request) {
  try {
    sameOrigin(request);const user=await requireUser(request),body=await input(request),packageId=Number(body.packageId),id=String(body.requestId||'');
    if(!Number.isSafeInteger(packageId)||packageId<1||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))throw new ApiError(400,'充值参数无效');
    const orderId='VP'+id.replaceAll('-','').toUpperCase();
    await transaction(async c=>{
      await lockMallUser(c,user.id);
      const existing=await rows<{user_id:number;product_id:number;points_channel:string}>('SELECT user_id,product_id,points_channel FROM orders WHERE id=? FOR UPDATE',[orderId],c);
      if(existing[0]){if(Number(existing[0].user_id)!==user.id||Number(existing[0].product_id)!==packageId||existing[0].points_channel!=='vpn')throw new ApiError(409,'充值任务不匹配');return;}
      const packs=await rows<{id:number;price:number;points_amount:number}>("SELECT id,price,points_amount FROM products WHERE id=? AND product_type='points' AND points_channel='vpn' AND status='active' FOR UPDATE",[packageId],c);
      const pack=packs[0];if(!pack||!Number.isSafeInteger(Number(pack.points_amount))||Number(pack.points_amount)<1||Number(pack.points_amount)>1000000||Number(pack.price)<=0)throw new ApiError(400,'充值套餐不可用');
      const qrs=await rows("SELECT id FROM payment_qrs WHERE product_id=? AND amount=? AND status='active' AND image_url IS NOT NULL AND image_url<>''",[packageId,pack.price],c);
      if(!qrs.length)throw new ApiError(409,'该套餐尚未配置收款方式');
      await execute("INSERT INTO orders(id,user_id,product_id,amount,status,delivery_content,recharge_json,created_at,points_amount,points_channel) VALUES(?,?,?,?,'pending','','',?,?,'vpn')",[orderId,user.id,packageId,pack.price,new Date().toISOString(),pack.points_amount],c);
    });
    return NextResponse.json({ok:true,orderId,message:'请扫码付款，等待管理员核验；核验后到账两站共享积分。'},{headers:privateHeaders});
  }catch(error){return respondError(error);}
}
