import { type DbConnection, rows, execute, transaction, utc } from "./db";
import { ApiError } from "./http";
import { referralRateBps, commissionCents } from "./rules";
import { syncUser } from "./subscriptions";
type Plan = {id:number; price_cents:number; duration_days:number; traffic_bytes:number; can_carry:number; active:number; is_trial:number };
type Order = {id:string;user_id:number;plan_id:number;amount_cents:number;status:string};
async function lockUser(c:DbConnection,id:number) {
  // Explicit separate locks keep the shared users row first, including local authentication.
  const u=await rows<{id:number}>("SELECT id FROM users WHERE id=? AND status='active' FOR UPDATE",[id],c);
  if (!u[0]) throw new ApiError(404,"用户不存在");
  const profiles=await rows<{referred_by:number|null}>("SELECT referred_by FROM vpn_user_profiles WHERE user_id=? FOR UPDATE",[id],c);
  if(!profiles[0])throw new ApiError(409,"VPN账户资料尚未初始化，请重新登录");
  return {...u[0],referred_by:profiles[0].referred_by};
}
export async function createOrder(userId:number,planId:number,id:string,expectedPrice:number):Promise<string> {
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)||!Number.isSafeInteger(expectedPrice)||expectedPrice<1)throw new ApiError(400,"订单任务编号或金额无效");
  return transaction(async c=>{
    await lockUser(c,userId);
    const [existing]=await rows<{user_id:number;plan_id:number;payment_method:string}>("SELECT user_id,plan_id,payment_method FROM vpn_orders WHERE id=? FOR UPDATE",[id],c);
    if(existing){if(Number(existing.user_id)!==userId||Number(existing.plan_id)!==planId||existing.payment_method!=="manual")throw new ApiError(409,"订单任务不匹配");return id;}
    const [plan]=await rows<Plan&{name:string}>("SELECT * FROM vpn_plans WHERE id=? AND active=1 AND is_trial=0 FOR UPDATE",[planId],c);
    if(!plan||Number(plan.price_cents)<1)throw new ApiError(400,"套餐不可购买");
    if(Number(plan.price_cents)!==expectedPrice)throw new ApiError(409,"套餐价格已变化，请刷新套餐后重新购买");
    const qrs=await rows<{type:string;image_url:string}>("SELECT type,image_url FROM vpn_plan_payment_qrs WHERE plan_id=? AND amount_cents=? AND enabled=1 AND image_url<>'' FOR UPDATE",[planId,plan.price_cents],c);
    const wechat=qrs.find(q=>q.type==='wechat')?.image_url||'',alipay=qrs.find(q=>q.type==='alipay')?.image_url||'';
    if(!wechat&&!alipay)throw new ApiError(409,"此金额尚未配置收款码，请联系管理员");
    await execute("INSERT INTO vpn_orders(id,user_id,plan_id,amount_cents,payment_method) VALUES(?,?,?,?,'manual')",[id,userId,planId,plan.price_cents],c);
    await execute("INSERT INTO vpn_cash_order_details(order_id,plan_name,duration_days,traffic_bytes,can_carry,wechat_image,alipay_image) VALUES(?,?,?,?,?,?,?)",[id,plan.name,plan.duration_days,plan.traffic_bytes,plan.can_carry,wechat,alipay],c);
    return id;
  });
}
export async function approveOrder(adminId:number,orderId:string,reference:string):Promise<void> {
  // First read user id without row-lock, then lock user before order to avoid deadlocks with activation.
  const lookup=await rows<Order>("SELECT id,user_id FROM vpn_orders WHERE id=?",[orderId]);
  if(!lookup[0]) throw new ApiError(404,"订单不存在");
  await transaction(async c=>{
    const user=await lockUser(c,lookup[0].user_id);
    const orders=await rows<Order>("SELECT * FROM vpn_orders WHERE id=? FOR UPDATE",[orderId],c);
    const order=orders[0];
    if(!order || order.user_id!==user.id) throw new ApiError(409,"订单已变化");
    if(order.status!=="pending") throw new ApiError(409,"订单已被处理");
    const plans=await rows<Plan>("SELECT * FROM vpn_plans WHERE id=?",[order.plan_id],c);
    const [snapshot]=await rows<Plan>("SELECT duration_days,traffic_bytes,can_carry FROM vpn_cash_order_details WHERE order_id=?",[orderId],c);
    const plan=plans[0] ? {...plans[0],...snapshot} : undefined;
    if(!plan) throw new ApiError(409,"套餐信息不存在");
    await execute("UPDATE vpn_orders SET status='paid',paid_at=?,reviewed_by=?,receipt_reference=? WHERE id=?",
      [utc(new Date()),adminId,reference,orderId],c);
    await execute("INSERT INTO vpn_subscriptions(user_id,plan_id,order_id,duration_days,base_bytes,can_carry) VALUES(?,?,?,?,?,?)",
      [user.id,plan.id,orderId,plan.duration_days,plan.traffic_bytes,plan.can_carry],c);
    await syncUser(c,user.id);
    if(user.referred_by && user.referred_by!==user.id && order.amount_cents>0) {
      const total=await rows<{sum:number}>(
        "SELECT COALESCE(SUM(o.amount_cents),0) AS sum FROM vpn_orders o JOIN vpn_user_profiles u ON u.user_id=o.user_id WHERE u.referred_by=? AND o.status='paid'",
        [user.referred_by],c);
      const bps=referralRateBps(Number(total[0]?.sum || 0));
      await execute("INSERT INTO vpn_referral_credits(referrer_id,referred_user_id,order_id,commission_bps,commission_cents) VALUES(?,?,?,?,?)",
        [user.referred_by,user.id,orderId,bps,commissionCents(order.amount_cents,bps)],c);
    }
    await execute("INSERT INTO vpn_audit(actor_id,action,target_type,target_id) VALUES(?,'order.approve','order',?)",[adminId,orderId],c);
  });
}
export async function rejectOrder(adminId:number,orderId:string):Promise<void>{
  await transaction(async c=>{
    const result=await execute("UPDATE vpn_orders SET status='rejected',reviewed_by=? WHERE id=? AND status='pending'",[adminId,orderId],c) as {affectedRows:number};
    if(result.affectedRows!==1)throw new ApiError(409,"订单不存在或已处理");
    await execute("INSERT INTO vpn_audit(actor_id,action,target_type,target_id) VALUES(?,'order.reject','order',?)",[adminId,orderId],c);
  });
}
