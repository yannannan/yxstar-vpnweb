import { rows,execute,transaction,type DbConnection } from './db';
import { ApiError } from './http';
export async function lockMallUser(c:DbConnection,id:number) {
  const users=await rows<{id:number}>("SELECT id FROM users WHERE id=? AND status='active' FOR UPDATE",[id],c);
  if(!users[0])throw new ApiError(401,'商城账号不存在或已停用');
}
// Identical lock order, welcome operation id and ledger format as yxshopdev.
export async function ensureWallet(c:DbConnection,id:number) {
  const wallet=await rows<{balance:number}>('SELECT balance FROM points_wallets WHERE user_id=? FOR UPDATE',[id],c);
  if(wallet[0])return Number(wallet[0].balance);
  const now=new Date().toISOString();
  await execute('INSERT INTO points_wallets(user_id,balance,created_at,updated_at) VALUES(?,100,?,?)',[id,now,now],c);
  await execute("INSERT INTO points_ledger(operation_id,user_id,kind,delta,balance_after,product_id,order_id,created_at) VALUES(?,?,'welcome',100,100,NULL,NULL,?)",[`welcome:${id}`,id,now],c);
  return 100;
}
export function pointsBalance(id:number) { return transaction(async c=>{await lockMallUser(c,id);return ensureWallet(c,id);}); }
