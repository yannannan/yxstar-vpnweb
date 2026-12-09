import { createHash,randomBytes,timingSafeEqual } from 'node:crypto';
export const randomToken=()=>randomBytes(32).toString('base64url');
export const challenge=(value:string)=>createHash('sha256').update(value).digest('base64url');
export function equal(a:string,b:string) {const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function ssoConfig() {
  const mall=new URL(process.env.MALL_ORIGIN||'');const app=new URL(process.env.APP_ORIGIN||'');
  for(const u of [mall,app])if(u.username||u.password||u.pathname!=='/'||u.search||u.hash||!['http:','https:'].includes(u.protocol)||(process.env.NODE_ENV==='production'&&u.protocol!=='https:'))throw Error('请配置正确的 HTTPS 站点来源');
  const secret=process.env.MALL_SSO_CLIENT_SECRET||'';if(secret.length<32)throw Error('请配置单点登录密钥');
  return {mall:mall.origin,app:app.origin,client:process.env.MALL_SSO_CLIENT_ID||'yxstar-vpn',secret,callback:app.origin+'/api/auth/sso/callback'};
}
