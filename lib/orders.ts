import { randomUUID } from "node:crypto";
import { type DbConnection, rows, execute, transaction, utc } from "./db";
import { ApiError } from "./http";
import { referralRateBps, commissionCents } from "./rules";
import { syncUser } from "./subscriptions";
import { ensureWallet } from "./mall-points";
type Plan = {id:number; price_cents:number; duration_days:number; traffic_bytes:number; can_carry:number; active:number; is_trial:number };
type Order = {id:string;user_id:number;plan_id:number;amount_cents:number;status:string};
async function lockUser(c:DbConnection,id:number) {
  // Explicit separate locks keep the shared users row first, including SSO.
  const u=await rows<{id:number}>("SELECT id FROM users WHERE id=? AND status='active' FOR UPDATE",[id],c);
  if (!u[0]) throw new ApiError(404,"用户不存在");
  const profiles=await rows<{referred_by:number|null}>("SELECT referred_by FROM vpn_user_profiles WHERE user_id=? FOR UPDATE",[id],c);
  if(!profiles[0])throw new ApiError(409,"VPN账户资料尚未初始化，请重新登录");
  return {...u[0],referred_by:profiles[0].referred_by};
}
export async function createOrder(userId:number,planId:number):Promise<string> {
  return transaction(async c=>{
    await lockUser(c,userId);
    const plans=await rows<Plan>("SELECT * FROM vpn_plans WHERE id=? AND active=1 AND is_trial=0 FOR UPDATE",[planId],c);
    if(!plans[0])throw new ApiError(400,"套餐不可购买");
    const id=randomUUID();
    await execute("INSERT INTO vpn_orders(id,user_id,plan_id,amount_cents) VALUES(?,?,?,?)",[id,userId,planId,plans[0].price_cents],c);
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
    const plan=plans[0];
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
  const result=await execute("UPDATE vpn_orders SET status='rejected',reviewed_by=? WHERE id=? AND status='pending'",[adminId,orderId]) as {affectedRows:number};
  if(result.affectedRows!==1)throw new ApiError(409,"订单不存在或已处理");
  await execute("INSERT INTO vpn_audit(actor_id,action,target_type,target_id) VALUES(?,'order.reject','order',?)",[adminId,orderId]);
}

// The caller supplies a stable UUID per click, reused after network errors.
export async function redeemPlan(userId:number,planId:number,id:string,expectedPoints:number) {
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))throw new ApiError(400,"兑换任务编号无效");
  return transaction(async c=>{
    await lockUser(c,userId);
    const existing=await rows<{user_id:number;plan_id:number;payment_method:string;points_spent:number;status:string}>("SELECT user_id,plan_id,payment_method,points_spent,status FROM vpn_orders WHERE id=? FOR UPDATE",[id],c);
    if(existing[0]){
      if(Number(existing[0].user_id)!==userId||Number(existing[0].plan_id)!==planId||existing[0].payment_method!=="points"||existing[0].status!=="paid")throw new ApiError(409,"兑换任务与订单不匹配");
      return {orderId:id,pointsSpent:Number(existing[0].points_spent),duplicate:true};
    }
    const plans=await rows<Plan&{points_price:number}>("SELECT * FROM vpn_plans WHERE id=? AND active=1 AND is_trial=0 FOR UPDATE",[planId],c);
    const plan=plans[0],cost=Number(plan?.points_price||0);
    if(!plan||!Number.isSafeInteger(cost)||cost<1||cost>1000000)throw new ApiError(400,"该套餐尚未开放积分兑换");
    if(expectedPoints!==cost)throw new ApiError(409,"套餐积分价格已变化，请刷新后重试");
    const balance=await ensureWallet(c,userId);
    if(balance<cost)throw new ApiError(402,"共享积分余额不足，请先充值");
    const now=new Date();
    await execute("INSERT INTO vpn_orders(id,user_id,plan_id,amount_cents,status,payment_method,points_spent,paid_at) VALUES(?,?,?,0,'paid','points',?,?)",[id,userId,planId,cost,utc(now)],c);
    const debit=await execute("UPDATE points_wallets SET balance=balance-?,updated_at=? WHERE user_id=? AND balance>=?",[cost,now.toISOString(),userId,cost],c) as {affectedRows:number};
    if(debit.affectedRows!==1)throw new ApiError(409,"积分余额已变化");
    await execute("INSERT INTO points_ledger(operation_id,user_id,kind,delta,balance_after,product_id,order_id,created_at) VALUES(?,?,'consume',?,?,NULL,?,?)",[`vpn:redeem:${id}`,userId,-cost,balance-cost,`vpn:${id}`,now.toISOString()],c);
    await execute("INSERT INTO vpn_subscriptions(user_id,plan_id,order_id,duration_days,base_bytes,can_carry) VALUES(?,?,?,?,?,?)",[userId,planId,id,plan.duration_days,plan.traffic_bytes,plan.can_carry],c);
    await syncUser(c,userId);
    return {orderId:id,pointsSpent:cost,duplicate:false};
  });
}
