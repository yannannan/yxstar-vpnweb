import { randomUUID } from "node:crypto";
import { type DbConnection, rows, execute, transaction, utc } from "./db";
import { ApiError } from "./http";
import { referralRateBps, commissionCents } from "./rules";
import { syncUser } from "./subscriptions";
type Plan = {id:number; price_cents:number; duration_days:number; traffic_bytes:number; can_carry:number; active:number; is_trial:number };
type Order = {id:string;user_id:number;plan_id:number;amount_cents:number;status:string};
async function lockUser(c:DbConnection,id:number) {
  const u=await rows<{id:number;referred_by:number|null}>("SELECT id,referred_by FROM vpn_users WHERE id=? AND status='active' FOR UPDATE",[id],c);
  if (!u[0]) throw new ApiError(404,"用户不存在");
  return u[0];
}
export async function createOrder(userId:number,planId:number):Promise<string> {
  return transaction(async c=>{
    await lockUser(c,userId);
    const plans=await rows<Plan>("SELECT * FROM vpn_plans WHERE id=? AND active=1 AND is_trial=0",[planId],c);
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
        "SELECT COALESCE(SUM(o.amount_cents),0) AS sum FROM vpn_orders o JOIN vpn_users u ON u.id=o.user_id WHERE u.referred_by=? AND o.status='paid'",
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
