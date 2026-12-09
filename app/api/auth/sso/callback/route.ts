import { NextRequest,NextResponse } from 'next/server';
import { ssoConfig,equal } from '@/lib/sso';
import { ensureProfile,issueSession } from '@/lib/auth';
import { rows,execute,transaction } from '@/lib/db';
export async function GET(request:NextRequest) {
  let response:NextResponse;
  try {
    const c=ssoConfig(),params=new URL(request.url).searchParams,code=params.get('code')||'',state=params.get('state')||'';
    const flow=JSON.parse(request.cookies.get('vpn_sso_flow')?.value||'{}') as {state?:string;verifier?:string;ref?:string};
    if(!/^[\w-]{43}$/.test(code)||!flow.state||!flow.verifier||!equal(state,flow.state))throw Error('Invalid login state');
    const exchange=await fetch(c.mall+'/api/sso/token',{method:'POST',headers:{'Content-Type':'application/json','x-sso-client-secret':c.secret},body:JSON.stringify({client_id:c.client,redirect_uri:c.callback,code,code_verifier:flow.verifier}),signal:AbortSignal.timeout(10000),cache:'no-store',redirect:'error'});
    if(!exchange.ok)throw Error('SSO exchange failed');
    const result=await exchange.json() as {user?:{id:number;phone:string}};
    if(!Number.isSafeInteger(result.user?.id)||!result.user?.phone)throw Error('Invalid account');
    const user=await rows<{id:number}>("SELECT id FROM users WHERE id=? AND phone=? AND status='active'",[result.user.id,result.user.phone]);
    if(!user[0])throw Error('Shared database account mismatch');
    await ensureProfile(user[0].id);
    if(flow.ref)await transaction(async conn=>{
      await rows('SELECT id FROM users WHERE id=? FOR UPDATE',[user[0].id],conn);
      const referral=await rows<{user_id:number}>("SELECT p.user_id FROM vpn_user_profiles p JOIN users u ON u.id=p.user_id WHERE p.referral_code=? AND u.status='active'",[flow.ref],conn);
      if(referral[0]&&referral[0].user_id!==user[0].id)await execute('UPDATE vpn_user_profiles SET referred_by=? WHERE user_id=? AND referred_by IS NULL',[referral[0].user_id,user[0].id],conn);
    });
    response=NextResponse.redirect(c.app+'/dashboard');await issueSession(user[0].id,response);
  } catch {response=NextResponse.redirect(new URL('/login?error=sso',request.url));}
  response.cookies.set('vpn_sso_flow','',{path:'/api/auth/sso',maxAge:0,httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax'});
  response.headers.set('Cache-Control','no-store');response.headers.set('Referrer-Policy','no-referrer');return response;
}
