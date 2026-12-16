import { createHash,randomBytes } from 'node:crypto';
import { rows,execute,utc,plusDays,type DbConnection } from './db';
import { ApiError } from './http';
import type { NextResponse } from 'next/server';
export type User={id:number;phone:string;email:string;role:'user'|'admin';referral_code:string;referred_by:number|null;trial_claimed:number;status:string};
export const tokenHash=(value:string)=>createHash('sha256').update(value).digest('hex');
export const makeToken=()=>randomBytes(32).toString('base64url');
export const makeReferral=()=>randomBytes(8).toString('hex').toUpperCase();
export async function ensureProfile(id:number,connection?:DbConnection) { await execute('INSERT IGNORE INTO vpn_user_profiles(user_id,referral_code) VALUES(?,?)',[id,makeReferral()],connection); }
export async function sessionUser(request:Request):Promise<User|null> {
  const encoded=request.headers.get('cookie')?.match(/(?:^|;\s*)yx_vpn_session=([^;]*)/)?.[1];
  let raw:string;try{raw=decodeURIComponent(encoded||'');}catch{return null;}
  if(!/^[\w-]{43}$/.test(raw))return null;
  const list=await rows<User>(`SELECT u.id,u.phone,u.email,u.status,CASE WHEN u.permission_type='10002' THEN 'admin' ELSE 'user' END AS role,p.referral_code,p.referred_by,p.trial_claimed
    FROM vpn_sessions s JOIN users u ON u.id=s.user_id JOIN vpn_user_profiles p ON p.user_id=u.id
    WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP(3) AND u.status='active' LIMIT 1`,[tokenHash(raw)]);
  return list[0]||null;
}
export async function requireUser(request:Request) { const user=await sessionUser(request);if(!user)throw new ApiError(401,'请先登录畅游 VPN');return user; }
export async function requireAdmin(request:Request) { const user=await requireUser(request);if(user.role!=='admin')throw new ApiError(403,'需要商城超级管理员权限（10002）');return user; }
export async function issueSession(id:number,response:NextResponse,connection?:DbConnection) {
  const raw=makeToken();await execute('INSERT INTO vpn_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)',[tokenHash(raw),id,utc(plusDays(new Date(),30))],connection);
  response.cookies.set('yx_vpn_session',raw,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:30*86400});
}
export async function dropSession(response:NextResponse,request?:Request) {
  const encoded=request?.headers.get('cookie')?.match(/(?:^|;\s*)yx_vpn_session=([^;]*)/)?.[1];
  if(encoded){let raw='';try{raw=decodeURIComponent(encoded);}catch{}if(raw)await execute('DELETE FROM vpn_sessions WHERE token_hash=?',[tokenHash(raw)]);}
  response.cookies.set('yx_vpn_session','',{path:'/',maxAge:0,httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});
}
