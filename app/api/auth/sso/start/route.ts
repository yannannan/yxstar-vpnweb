import { NextResponse } from 'next/server';
import { ssoConfig,randomToken,challenge } from '@/lib/sso';
export async function GET(request:Request) {
  try {
    const c=ssoConfig(),state=randomToken(),verifier=randomToken(),ref=new URL(request.url).searchParams.get('ref')||'';
    const url=new URL(c.mall+'/sso/authorize');url.search=new URLSearchParams({client_id:c.client,redirect_uri:c.callback,state,code_challenge:challenge(verifier),code_challenge_method:'S256'}).toString();
    const response=NextResponse.redirect(url);response.headers.set('Cache-Control','no-store');response.headers.set('Referrer-Policy','no-referrer');
    response.cookies.set('vpn_sso_flow',JSON.stringify({state,verifier,ref:/^[A-Z0-9]{16}$/.test(ref)?ref:''}),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/api/auth/sso',maxAge:600});
    return response;
  } catch {return NextResponse.json({error:'单点登录尚未配置，请联系管理员'},{status:503});}
}
