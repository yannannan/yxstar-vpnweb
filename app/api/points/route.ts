import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { rows } from '@/lib/db';
import { pointsBalance } from '@/lib/mall-points';
import { sameOrigin,respondError,privateHeaders } from '@/lib/http';
export async function GET(request:Request) {
  try {
    const user=await requireUser(request);
    const ledger=await rows('SELECT kind,delta,balance_after,order_id,created_at FROM points_ledger WHERE user_id=? ORDER BY created_at DESC,operation_id DESC LIMIT 30',[user.id]);
    return NextResponse.json({balance:await pointsBalance(user.id),ledger,mallPointsUrl:new URL(process.env.MALL_ORIGIN||'https://www.yxstar.shop').origin+'/points'},{headers:privateHeaders});
  }catch(error){return respondError(error);}
}
export async function POST(request:Request) {
  try {sameOrigin(request);await requireUser(request);return NextResponse.json({error:'VPN已改为人民币直接购买套餐，积分页面仅供查看，请前往订阅套餐购买。'},{status:410,headers:privateHeaders});}catch(error){return respondError(error);}
}
