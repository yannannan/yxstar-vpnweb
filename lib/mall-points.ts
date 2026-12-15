import { rows } from './db';
// 与商城显示规则一致：未创建钱包时显示默认100积分；只查询，绝不初始化钱包或写流水。
export async function pointsBalance(id:number) {
  const wallets=await rows<{balance:number}>('SELECT balance FROM points_wallets WHERE user_id=?',[id]);
  return wallets[0] ? Number(wallets[0].balance) : 100;
}
