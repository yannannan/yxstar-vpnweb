"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Plan = {id:number;slug:string;name:string;price_cents:number;points_price:number;duration_days:number;traffic_bytes:number;device_limit:number;can_carry:number;active:number;is_trial:number;description:string};
type Order = {id:string;amount_cents:number;status:string;created_at:string;paid_at?:string;plan_name:string;email?:string;phone?:string;receipt_reference?:string};
type Subscription = {id:number;status:string;base_bytes:number;inherited_bytes:number;used_bytes:number;starts_at:string|null;expires_at:string|null;plan_name:string};
type Dashboard = {pointsBalance:number;user:{phone:string;email:string;role:string;referralCode:string;trialClaimed:boolean};subs:Subscription[];orders:Order[];tokenIssued:boolean;referral?:{total:string;accrued:string}};
type Admin = {orders:Order[];plans:Plan[];nodes:{id:number;name:string;country:string;server:string;port:number;protocol:string;enabled:number}[];summary:{users:string;paid:string;pending:string};trial:{serviceEnabled:boolean}};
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
  if(!response.ok) throw new Error(String(json.error || "请求失败（"+response.status+"）"));
  return json;
}
function Notice({message,error=false}:{message:string;error?:boolean}) {return message?<div role={error?"alert":"status"} className={"notice "+(error?"notice-error":"notice-ok")}>{message}</div>:null;}
function Loading(){return <div className="loading-panel">正在读取服务数据…</div>;}
function Empty({children}:{children:React.ReactNode}){return <div className="empty-state">{children}</div>;}

export function PlansView(){
  const [plans,setPlans]=useState<Plan[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(0),[message,setMessage]=useState("");
  useEffect(()=>{read("/api/plans").then(data=>setPlans(data.plans as Plan[])).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
  const requests=useRef<Record<string,string>>({});
  async function buy(id:number,paymentMethod="manual",expectedPoints=0){
    setBusy(id);setError("");setMessage("");
    try{
      const key=id+":"+paymentMethod;
      const requestId=requests.current[key] ||= crypto.randomUUID();
      const data=await read("/api/orders",{planId:id,paymentMethod,requestId,expectedPoints});
      delete requests.current[key];
      setMessage(String(data.message||"订单已创建"));
    }catch(e){setError((e as Error).message);}finally{setBusy(0);}
  }
  return <section className="container section-slim"><Notice message={error} error/><Notice message={message}/>
    {loading?<Loading/>:plans.length===0?<Empty>暂无已上架套餐。请先由管理员配置数据库与套餐。</Empty>:
    <div className="plans-grid">{plans.map((plan,index)=><article className={"plan-card "+(index===1?"plan-featured":"")} key={plan.id}>
      {index===1&&<span className="plan-recommend">推荐选择</span>}
      <div className="plan-top"><span className="plan-type">YXSTAR / {plan.slug.toUpperCase()}</span><h2>{plan.name}</h2><p>{plan.description}</p></div>
      <div className="plan-price">{money(plan.price_cents)} <small>/ {plan.duration_days} 天</small></div>
      <div className="plan-line"/>
      <ul className="plan-benefits"><li><span>✓</span> 总流量 {gib(plan.traffic_bytes)}</li><li><span>✓</span> {plan.device_limit} 台设备额度（设备并发尚待接入）</li>
      <li><span>✓</span> {plan.can_carry?"支持符合规则的流量继承":"不支持流量继承"}</li><li><span>✓</span> 套餐排队与订单查询</li></ul>
      <button className={"btn "+(index===1?"btn-primary":"btn-outline")} disabled={busy!==0} onClick={()=>buy(plan.id)}>{busy===plan.id?"提交中…":"创建购买订单"} <span>→</span></button>
      {Number(plan.points_price)>0&&<button className="btn btn-outline" style={{marginTop:12}} disabled={busy!==0} onClick={()=>buy(plan.id,"points",Number(plan.points_price))}>{plan.points_price} 共享积分兑换</button>}
    </article>)}</div>}
    <p className="helper-text">演示套餐初始价格不代表 Devpn 官方售价。点击创建订单不会扣费，管理员人工核验付款后才会开通。</p>
  </section>;
}

export function AuthView({mode}:{mode:"login"|"register"}){
  const [ref,setRef]=useState(""),[failed,setFailed]=useState(false);
  useEffect(()=>{const p=new URLSearchParams(window.location.search);setRef(p.get("ref")||"");setFailed(p.get("error")==="sso");},[]);
  return <div className="auth-wrap"><div className="auth-art"><span className="section-kicker">YXSTAR ACCOUNT</span><h1>一个账户，<br/>两站共享积分。</h1><p>使用宇星商城手机号账户登录 VPN，充值和消费使用同一个积分余额。</p></div><section className="auth-form panel"><h2>{mode==="register"?"开通宇星账户":"登录宇星脉通VPN"}</h2><p>前往宇星商城完成手机号验证，随后自动返回 VPN。已有商城账户可直接使用。</p><Notice message={failed?"登录授权未完成，请重新发起登录；若持续失败，请联系管理员检查配置。":""} error/><a className="btn btn-primary wide" href={"/api/auth/sso/start"+(ref?"?ref="+encodeURIComponent(ref):"")}>通过宇星商城登录 / 注册 →</a><p className="tiny">两站使用独立域名；本页通过单点登录确认身份，不接收商城密码或短信验证码。</p></section></div>;
}

export function DashboardView(){
  const [data,setData]=useState<Dashboard|null>(null),[err,setErr]=useState(""),[loading,setLoading]=useState(true);
  const [url,setUrl]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  useEffect(()=>{read("/api/dashboard").then(d=>setData(d as unknown as Dashboard)).catch(e=>setErr(e.message)).finally(()=>setLoading(false));},[]);
  async function rotate(){
    if(data?.tokenIssued&&!window.confirm("更换链接会让旧客户端中的订阅地址立即失效，确定继续吗？"))return;
    setBusy(true);setErr("");setMessage("");
    try{
      const result=await read("/api/dashboard",{action:"rotate-subscription"});
      setUrl(String(result.url));setMessage(String(result.notice));setData(current=>current?{...current,tokenIssued:true}:current);
    }catch(e){setErr((e as Error).message);}finally{setBusy(false);}
  }
  async function logout(){try{await read("/api/auth/logout",{});window.location.href="/";}catch(e){setErr((e as Error).message);}}
  if(loading)return <section className="container section-slim"><Loading/></section>;
  if(!data)return <section className="container page-intro"><h1>会员中心</h1><Notice message={err} error/><Link className="btn btn-primary" href="/login">前往登录</Link></section>;
  const active=data.subs.find(x=>x.status==="active"),queue=data.subs.filter(x=>x.status==="queued"),base=active?Number(active.base_bytes)+Number(active.inherited_bytes):0;
  return <div className="container dashboard"><div className="dashboard-head"><div><span className="section-kicker">MY DASHBOARD</span><h1>你好，{data.user.phone}</h1><p>管理订阅权益、订单和专属连接地址。</p></div><div className="button-row">{data.user.role==="admin"&&<Link className="btn btn-outline" href="/admin">运营后台</Link>}<button className="btn btn-outline" onClick={logout}>退出登录</button></div></div>
    <Notice message={err} error/><Notice message={message}/>
    <div className="stat-grid">
      <div className="stat-card"><span>商城与VPN共享积分</span><strong>{data.pointsBalance}</strong><Link href="/points">VPN充值与积分明细 →</Link></div>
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
      <div className="panel"><h2>我的邀请信息</h2>{loading?<Loading/>:!data?<><Notice message={error} error/><Link href="/login">登录后查看邀请信息 →</Link></>:<>
        <p>已邀请 <strong>{data.invited}</strong> 人 · 邀请代码 <strong>{data.code}</strong></p>
        <div className="copy-row"><input readOnly value={data.inviteUrl}/><button className="btn btn-primary" onClick={()=>navigator.clipboard.writeText(data.inviteUrl).then(()=>setCopy(true)).catch(()=>setError("请手动复制链接"))}>{copy?"已复制":"复制邀请链接"}</button></div>
        <Notice message={error} error/><h3>返佣记录</h3><div className="table-scroll"><table><thead><tr><th>订单金额</th><th>佣金比例</th><th>佣金金额</th><th>状态</th></tr></thead><tbody>{data.credits.map((c,i)=><tr key={i}><td>{money(c.amount_cents)}</td><td>{(c.commission_bps/100).toFixed(0)}%</td><td>{money(c.commission_cents)}</td><td>{status[c.status]||c.status}</td></tr>)}</tbody></table>{!data.credits.length&&<Empty>尚无有效推广佣金。</Empty>}</div></>}</div>
    </div></div>;
}

export function AdminView(){
  const [data,setData]=useState<Admin|null>(null),[error,setError]=useState(""),[info,setInfo]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [refs,setRefs]=useState<Record<string,string>>({});
  const [planPoints,setPlanPoints]=useState<Record<number,string>>({});
  const [plan,setPlan]=useState({name:"",slug:"",priceCents:"",pointsPrice:"0",durationDays:"31",trafficGiB:"100",deviceLimit:"2",canCarry:false});
  const [node,setNode]=useState({name:"",country:"",server:"",port:"1080",protocol:"socks5"});
  async function load(){
    setLoading(true);
    try{setData(await read("/api/admin") as unknown as Admin);setError("");}catch(e){setError((e as Error).message);}
    finally{setLoading(false);}
  }
  useEffect(()=>{void load();},[]);
  async function action(b:Record<string,unknown>){
    setBusy(true);setError("");setInfo("");
    try{
      await read("/api/admin",b);setInfo("操作成功，已刷新运营数据。");await load();
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  function approve(id:string){
    const reference=refs[id]?.trim()||"";
    if(!reference){setError("请先填写实际核验凭据，再批准订单");return;}
    if(window.confirm("请确认已通过独立渠道实际核实此订单的收款。批准后将立即生成权益并可能产生佣金，继续吗？"))void action({action:"approve-order",orderId:id,reference});
  }
  return <div className="container dashboard"><div className="dashboard-head"><div><span className="section-kicker">OPERATIONS CONSOLE</span><h1>宇星脉通VPN · 运营管理</h1><p>订单人工核验、套餐、节点与用户统计。所有变更均需要管理员会话。</p></div><Link className="btn btn-outline" href="/dashboard">返回会员中心</Link></div>
    <Notice message={error} error/><Notice message={info}/>{loading?<Loading/>:!data?<div className="panel"><p>请使用管理员账号登录，完成数据库初始化及后台账号创建。</p><Link href="/login">登录 →</Link></div>:<>
    <div className="stat-grid"><div className="stat-card"><span>用户总数</span><strong>{data.summary.users}</strong></div><div className="stat-card"><span>已核验订单</span><strong>{data.summary.paid}</strong></div><div className="stat-card"><span>待核验订单</span><strong>{data.summary.pending}</strong></div><div className="stat-card"><span>当前节点配置</span><strong>{data.nodes.length}</strong></div></div>
    <section className="panel table-panel"><div className="panel-head"><h2>7天免费试用</h2><span className="tag">{data.trial.serviceEnabled && data.plans.some(p=>p.slug==="trial" && p.active) ? "开放领取" : "已关闭"}</span></div><p>每账号一次，领取后有效期7天，流量额度使用试用套餐配置。关闭后停止新领取，已领取权益仍按原到期时间生效。</p>{!data.trial.serviceEnabled && <p className="notice">服务端总开关未开启。需将 ENABLE_FREE_TRIAL 设置为 true 并重启服务，后台开关才会对外生效。</p>}<button className="btn btn-outline" disabled={busy || !data.plans.some(p=>p.slug==="trial")} onClick={()=>void action({action:"toggle-trial",enabled:!data.plans.some(p=>p.slug==="trial" && p.active)})}>{data.plans.some(p=>p.slug==="trial" && p.active) ? "关闭试用领取" : "开启试用领取"}</button></section>
    <section className="panel table-panel"><div className="panel-head"><h2>订单人工核验</h2><span className="tag">不会自动扣款</span></div><div className="table-scroll"><table><thead><tr><th>客户</th><th>套餐 / 订单</th><th>金额</th><th>状态</th><th>核验与操作</th></tr></thead><tbody>{data.orders.map(o=><tr key={o.id}><td>{o.phone}<small>{o.email}</small></td><td>{o.plan_name}<small><code>{o.id}</code></small></td><td>{money(o.amount_cents)}</td><td>{status[o.status]||o.status}</td><td>{o.status==="pending"?<div className="action-cell"><input placeholder="输入实际付款核验编号" value={refs[o.id]||""} onChange={e=>setRefs(v=>({...v,[o.id]:e.target.value}))}/><button disabled={busy} onClick={()=>approve(o.id)}>核验开通</button><button disabled={busy} className="danger-link" onClick={()=>{if(window.confirm("确定拒绝此订单？"))void action({action:"reject-order",orderId:o.id});}}>拒绝</button></div>:<small>{o.receipt_reference||"已处理"}</small>}</td></tr>)}</tbody></table>{!data.orders.length&&<Empty>暂无订单。</Empty>}</div></section>
    <div className="two-col"><section className="panel"><h2>创建订阅套餐</h2><p>价格为人民币分，初始套餐仅为演示定价。</p><form className="admin-form" onSubmit={e=>{e.preventDefault();void action({action:"create-plan",name:plan.name,slug:plan.slug,priceCents:Number(plan.priceCents),pointsPrice:Number(plan.pointsPrice),durationDays:Number(plan.durationDays),trafficGiB:Number(plan.trafficGiB),deviceLimit:Number(plan.deviceLimit),canCarry:plan.canCarry});}}>
      <label>套餐名称<input required value={plan.name} onChange={e=>setPlan({...plan,name:e.target.value})}/></label><label>标识（英文小写）<input required pattern="[a-z0-9-]{2,64}" value={plan.slug} onChange={e=>setPlan({...plan,slug:e.target.value})}/></label>
      <div className="form-grid"><label>价格（分）<input type="number" min="0" required value={plan.priceCents} onChange={e=>setPlan({...plan,priceCents:e.target.value})}/></label><label>积分兑换价格（0为关闭）<input type="number" min="0" value={plan.pointsPrice} onChange={e=>setPlan({...plan,pointsPrice:e.target.value})}/></label><label>时长（天）<input type="number" min="1" value={plan.durationDays} onChange={e=>setPlan({...plan,durationDays:e.target.value})}/></label>
      <label>流量（GiB）<input type="number" min="1" value={plan.trafficGiB} onChange={e=>setPlan({...plan,trafficGiB:e.target.value})}/></label><label>设备额度<input type="number" min="1" value={plan.deviceLimit} onChange={e=>setPlan({...plan,deviceLimit:e.target.value})}/></label></div>
      <label className="check-inline"><input type="checkbox" checked={plan.canCarry} onChange={e=>setPlan({...plan,canCarry:e.target.checked})}/> 支持可继承的剩余流量</label><button className="btn btn-primary" disabled={busy}>保存套餐</button>
    </form></section>
    <section className="panel"><h2>添加授权代理节点</h2><p>首版支持无认证 HTTP / SOCKS5 节点配置。请输入你合法运营的服务器，不包含免费公网节点。</p><form className="admin-form" onSubmit={e=>{e.preventDefault();void action({action:"create-node",name:node.name,country:node.country,server:node.server,port:Number(node.port),protocol:node.protocol});}}>
      <label>节点名称<input required value={node.name} onChange={e=>setNode({...node,name:e.target.value})} placeholder="日本东京 01"/></label>
      <label>国家/地区<input required value={node.country} onChange={e=>setNode({...node,country:e.target.value})} placeholder="日本"/></label>
      <label>服务器域名/IP<input required value={node.server} onChange={e=>setNode({...node,server:e.target.value})} placeholder="proxy.example.com"/></label>
      <div className="form-grid"><label>端口<input type="number" min="1" max="65535" required value={node.port} onChange={e=>setNode({...node,port:e.target.value})}/></label><label>协议<select value={node.protocol} onChange={e=>setNode({...node,protocol:e.target.value})}><option value="socks5">SOCKS5</option><option value="http">HTTP</option></select></label></div>
      <button className="btn btn-primary" disabled={busy}>保存为停用节点</button>
    </form></section></div>
    <section className="panel table-panel"><h2>VPN套餐积分兑换</h2><p>使用商城共享余额兑换；积分价格为0时关闭该套餐的积分兑换。</p>{data.plans.filter(p=>p.slug!=="trial").map(p=><form className="copy-row" style={{marginTop:12}} key={p.id} onSubmit={e=>{e.preventDefault();void action({action:"set-plan-points",planId:p.id,pointsPrice:Number(planPoints[p.id]??p.points_price)});}}><strong>{p.name}</strong><input aria-label={p.name+"兑换积分"} type="number" min="0" max="1000000" value={planPoints[p.id]??p.points_price} onChange={e=>setPlanPoints(v=>({...v,[p.id]:e.target.value}))}/><button className="btn btn-outline" disabled={busy}>保存积分价格</button></form>)}</section>
    <section className="panel table-panel"><div className="panel-head"><h2>节点启用状态</h2><span className="tag">需要先自行核验节点</span></div><div className="table-scroll"><table><thead><tr><th>名称</th><th>位置</th><th>连接地址</th><th>协议</th><th>操作</th></tr></thead><tbody>{data.nodes.map(n=><tr key={n.id}><td>{n.name}</td><td>{n.country}</td><td>{n.server}:{n.port}</td><td>{n.protocol}</td><td><button disabled={busy} className="small-button" onClick={()=>{if(window.confirm((n.enabled?"停用":"启用")+"节点 "+n.name+"？请先确认线路属于你且已通过测试。"))void action({action:"toggle-node",nodeId:n.id,enabled:!n.enabled});}}>{n.enabled?"停用":"启用"}</button></td></tr>)}</tbody></table>{!data.nodes.length&&<Empty>没有节点。订阅链接会返回“未配置线路”，不会伪造可用线路。</Empty>}</div></section>
    </>}</div>;
}
