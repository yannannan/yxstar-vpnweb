"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SubscriptionPlanCard } from "@/components/subscription-plan-card";
import type { Plan } from "@/lib/plans";
import { CashCheckout } from "./cash-checkout";
import { useAccount, refreshAccount, signOutAccount } from '@/lib/account-client';
import type { AccountUser } from '@/lib/account-types';
import { UserAvatar } from './account-control';
import { LoginLink, requestLogin } from './auth-modal';


type Order = {id:string;amount_cents:number;status:string;created_at:string;paid_at?:string;plan_name:string;email?:string;phone?:string;receipt_reference?:string};
type Subscription = {id:number;status:string;base_bytes:number;inherited_bytes:number;used_bytes:number;starts_at:string|null;expires_at:string|null;plan_name:string};
type Dashboard = {user:{id:number};subs:Subscription[];orders:Order[];tokenIssued:boolean;referral?:{total:string;accrued:string}};
type Referral = {code:string;inviteUrl:string;invited:string;credits:{commission_cents:number;commission_bps:number;status:string;created_at:string;amount_cents:number}[];notice:string};
const money = (c:number) => "¥" + (Number(c)/100).toFixed(2);
const gib = (b:number) => (Number(b)/1073741824).toFixed(1) + " GiB";
const status:Record<string,string> = {pending:"待人工核验",paid:"已付款",rejected:"已拒绝",cancelled:"已取消",queued:"排队中",active:"使用中",expired:"已到期",accrued:"待结算",approved:"待支付"};
async function read(url:string,body?:Record<string,unknown>):Promise<Record<string,unknown>>{
  let response:Response;
  try {
    response=await fetch(url,{method:body?"POST":"GET",credentials:"same-origin",headers:body?{"Content-Type":"application/json"}:undefined,body:body?JSON.stringify(body):undefined,cache:"no-store"});
  } catch {throw new Error("网络请求失败，请检查服务是否运行");}
  let json:Record<string,unknown>={};
  try {json=await response.json() as Record<string,unknown>;} catch {throw new Error("服务端返回内容无效");}
  if(response.status===401) requestLogin();
  if(!response.ok) throw new Error(String(json.error || "请求失败（"+response.status+"）"));
  return json;
}
function Notice({message,error=false}:{message:string;error?:boolean}) {return message?<div role={error?"alert":"status"} className={"notice "+(error?"notice-error":"notice-ok")}>{message}</div>:null;}
function Loading(){return <div className="loading-panel">正在读取服务数据…</div>;}
function Empty({children}:{children:React.ReactNode}){return <div className="empty-state">{children}</div>;}

export function PlansView(){
  const [plans,setPlans]=useState<Plan[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(0),[message,setMessage]=useState(""),[checkout,setCheckout]=useState("");
  useEffect(()=>{read("/api/plans").then(data=>setPlans(data.plans as Plan[])).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
  const requests=useRef<Record<string,string>>({});
  async function buy(id:number,expectedPriceCents:number){
    setBusy(id);setError("");setMessage("");
    try{
      const key=String(id);
      const requestId=requests.current[key] ||= crypto.randomUUID();
      const data=await read("/api/orders",{planId:id,paymentMethod:"manual",requestId,expectedPriceCents});
      delete requests.current[key];
      setMessage(String(data.message||"订单已创建"));setCheckout(String(data.orderId));
    }catch(e){setError((e as Error).message);}finally{setBusy(0);}
  }
  return <section className="container section-slim subscription-section"><Notice message={error} error/><Notice message={message}/>
    {checkout&&<CashCheckout orderId={checkout} onClose={()=>setCheckout("")}/>}
    {loading?<Loading/>:plans.length===0?<Empty>暂无已上架套餐。请先由管理员配置数据库与套餐。</Empty>:
    <div className="subscription-catalog"><div className="subscription-grid">{plans.map(plan=><SubscriptionPlanCard key={plan.id} plan={plan} disabled={busy!==0} busy={busy===plan.id} onBuy={buy}/>)}</div></div>}
    <p className="helper-text">选择适合您的套餐，扫码付款并经核验后开通。畅游 VPN 与宇星脉通数字服务中心账号互通，套餐购买不影响共享积分余额。设备额度为套餐约定，当前不做并发强制限制；流量按套餐总量计算，不按月重置。</p>
  </section>;
}

export function DashboardView(){
  const {account,loading:accountLoading,error:accountError}=useAccount();
  if(accountLoading&&!account)return <section className="container section-slim"><Loading/></section>;
  if(!account&&accountError)return <section className="container page-intro"><h1>个人中心</h1><Notice message={accountError} error/><button className="btn btn-primary" onClick={()=>void refreshAccount()}>重试</button></section>;
  if(!account?.authenticated||!account.user)return <section className="container page-intro"><h1>个人中心</h1><p>登录后管理你的共享账户和VPN订阅。</p><LoginLink className="btn btn-primary">登录 / 注册</LoginLink></section>;
  return <SignedInDashboard key={account.user.id} user={account.user} pointsBalance={account.pointsBalance}/>;
}

function SignedInDashboard({user,pointsBalance}:{user:AccountUser;pointsBalance:number|null}){
  const [checkout,setCheckout]=useState("");
  const [data,setData]=useState<Dashboard|null>(null),[err,setErr]=useState(""),[loading,setLoading]=useState(true);
  const [url,setUrl]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    read("/api/dashboard").then(result=>{
      if(!active)return;
      const dashboard=result as unknown as Dashboard;
      if(dashboard.user.id!==user.id){void refreshAccount();throw Error('账户状态已变化，请重新加载');}
      setData(dashboard);
    }).catch(e=>{if(active)setErr(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[user.id,revision]);
  async function rotate(){
    if(data?.tokenIssued&&!window.confirm("更换链接会让旧客户端中的订阅地址立即失效，确定继续吗？"))return;
    setBusy(true);setErr("");setMessage("");
    try{
      const result=await read("/api/dashboard",{action:"rotate-subscription"});
      setUrl(String(result.url));setMessage(String(result.notice));setData(current=>current?{...current,tokenIssued:true}:current);
    }catch(e){setErr((e as Error).message);}finally{setBusy(false);}
  }
  async function logout(){try{await signOutAccount();window.location.href="/";}catch(e){setErr((e as Error).message);}}
  if(loading)return <section className="container section-slim"><Loading/></section>;
  if(!data)return <section className="container page-intro"><h1>个人中心</h1><Notice message={err} error/><button className="btn btn-primary" onClick={()=>{setErr('');setLoading(true);setRevision(value=>value+1);}}>重新加载</button></section>;
  const active=data.subs.find(x=>x.status==="active"),queue=data.subs.filter(x=>x.status==="queued"),base=active?Number(active.base_bytes)+Number(active.inherited_bytes):0;
  return <div className="container dashboard"><div className="dashboard-head"><div><span className="section-kicker">MY DASHBOARD</span><div className="dashboard-identity"><UserAvatar src={user.avatarUrl} name={user.nickname} size={58}/><div><h1>你好，{user.nickname}</h1><p>{user.maskedPhone} · 管理订阅权益、订单和专属连接地址。</p></div></div></div><div className="button-row"><Link className="btn btn-outline" href="/account">账号资料</Link>{user.role==="admin"&&<Link className="btn btn-outline" href="/admin">运营后台</Link>}<button className="btn btn-outline" onClick={logout}>退出登录</button></div></div>
    <Notice message={err} error/><Notice message={message}/>
    {checkout&&<CashCheckout orderId={checkout} onClose={()=>setCheckout("")}/>}
    <div className="stat-grid">
      <div className="stat-card"><span>数字服务中心积分（仅查看）</span><strong>{pointsBalance?.toLocaleString('zh-CN') ?? '—'}</strong><Link href="/points">查看共享积分与明细 →</Link></div>
      <div className="stat-card"><span>当前套餐</span><strong>{active?.plan_name||"尚未开通"}</strong><small>{active?.expires_at?"有效至 "+active.expires_at:"购买并核验后启用"}</small></div>
      <div className="stat-card"><span>当前流量剩余</span><strong>{active?gib(Math.max(0,base-Number(active.used_bytes))):"—"}</strong><small>{active?"总额度 "+gib(base):"暂无可用额度"}</small></div>
      <div className="stat-card"><span>排队套餐</span><strong>{queue.length}</strong><small>当前套餐结束后顺序生效</small></div>
      <div className="stat-card"><span>邀请账面奖励</span><strong>{money(Number(data.referral?.accrued||0))}</strong><small>尚不支持自动提现</small></div>
    </div>
    <div className="two-col"><section className="panel"><div className="panel-head"><h2>我的专属订阅链接</h2><span className="tag">{data.tokenIssued?"已经签发":"尚未生成"}</span></div>
      <p>生成符合当前节点配置的 Clash YAML 订阅地址。链接属于访问凭据，请勿公开。</p>
      <button className="btn btn-primary" disabled={busy} onClick={rotate}>{busy?"处理中…":data.tokenIssued?"重新生成并废止旧链接":"生成订阅链接"} →</button>
      {url&&<div className="token-once"><label>请现在复制并妥善保存（关闭或刷新后不再显示）<textarea readOnly rows={3} value={url}/></label><button className="btn btn-outline" onClick={()=>navigator.clipboard.writeText(url).then(()=>setMessage("已复制")).catch(()=>setMessage("请手动复制"))}>复制链接</button></div>}
      <p className="helper-text">仅当套餐有效且运营方配置了已授权节点，链接才能返回节点列表；未配置节点时会明确提示不可用。</p>
    </section><section className="panel"><div className="panel-head"><h2>订阅与到期状态</h2><Link href="/plans">查看套餐 →</Link></div>
      {data.subs.length?data.subs.slice(0,8).map(s=><div className="list-line" key={s.id}><div><strong>{s.plan_name}</strong><small>{s.starts_at?"开始 "+s.starts_at:"等待启用"}</small></div><div><span className={"state-chip state-"+s.status}>{status[s.status]||s.status}</span><small>{s.expires_at||"按顺序生效"}</small></div></div>):<Empty>暂无订阅记录。</Empty>}
    </section></div>
    <section className="panel table-panel"><div className="panel-head"><h2>最近订单</h2><Link href="/plans">购买套餐 →</Link></div><div className="table-scroll"><table><thead><tr><th>订单号</th><th>套餐</th><th>金额</th><th>状态</th><th>创建时间</th></tr></thead><tbody>{data.orders.map(o=><tr key={o.id}><td><code>{o.id.slice(0,8)}…</code></td><td>{o.plan_name}</td><td>{money(o.amount_cents)}</td><td><span className={"state-chip state-"+o.status}>{status[o.status]||o.status}</span></td><td>{o.created_at}</td></tr>)}</tbody></table>{!data.orders.length&&<Empty>暂无订单。前往套餐页创建第一笔订单。</Empty>}</div></section>
  </div>;
}

export function InviteView(){
  const [data,setData]=useState<Referral|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[copy,setCopy]=useState(false);
  useEffect(()=>{read("/api/referrals").then(d=>setData(d as unknown as Referral)).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
  return <div className="container"><div className="page-intro"><span className="section-kicker">REFER & EARN</span><h1>邀请朋友，一起体验</h1><p>记录邀请客户的付费行为，形成可追溯的返佣账簿。</p></div>
    <div className="section-slim"><div className="panel"><h2>佣金等级（参考商业模型）</h2><div className="tier-grid">{[["¥0–1,000","10%"],["¥1,000–5,000","15%"],["¥5,000–10,000","20%"],["¥10,000–50,000","25%"],["¥50,000–100,000","30%"],["¥100,000+","35%"]].map(t=><div className="tier" key={t[0]}><span>{t[0]}</span><strong>{t[1]}</strong></div>)}</div>
      <p className="helper-text">按累计推荐付款额设等级；本平台仅记录“待结算”账目。提现、返佣审核、税务合规及定期结算尚未上线。</p></div>
      <div className="panel"><h2>我的邀请信息</h2>{loading?<Loading/>:!data?<><Notice message={error} error/><LoginLink>登录后查看邀请信息 →</LoginLink></>:<>
        <p>已邀请 <strong>{data.invited}</strong> 人 · 邀请代码 <strong>{data.code}</strong></p>
        <div className="copy-row"><input readOnly value={data.inviteUrl}/><button className="btn btn-primary" onClick={()=>navigator.clipboard.writeText(data.inviteUrl).then(()=>setCopy(true)).catch(()=>setError("请手动复制链接"))}>{copy?"已复制":"复制邀请链接"}</button></div>
        <Notice message={error} error/><h3>返佣记录</h3><div className="table-scroll"><table><thead><tr><th>订单金额</th><th>佣金比例</th><th>佣金金额</th><th>状态</th></tr></thead><tbody>{data.credits.map((c,i)=><tr key={i}><td>{money(c.amount_cents)}</td><td>{(c.commission_bps/100).toFixed(0)}%</td><td>{money(c.commission_cents)}</td><td>{status[c.status]||c.status}</td></tr>)}</tbody></table>{!data.credits.length&&<Empty>尚无有效推广佣金。</Empty>}</div></>}</div>
    </div></div>;
}
