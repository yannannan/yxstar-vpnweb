"use client";
import { useCallback,useEffect,useRef,useState } from 'react';
import Link from 'next/link';
type Pack={id:number;name:string;price:number;points_amount:number;description:string};
type Order={id:string;name:string;amount:number;points_amount:number;status:string};
type Account={balance:number;packages:Pack[];orders:Order[];ledger:{kind:string;delta:number;balance_after:number;created_at:string}[];mallPointsUrl:string};
async function api(url:string,body?:object){const r=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'请求失败');return data;}
export function SharedPoints(){
  const [data,setData]=useState<Account|null>(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [checkout,setCheckout]=useState<{order:Order;qrs:{type:string;image_url:string}[]}|null>(null);
  const requests=useRef<Record<number,string>>({});
  const load=useCallback(async()=>{try{setData(await api('/api/points'));setError('');}catch(e){setError((e as Error).message);}},[]);
  useEffect(()=>{void load();},[load]);
  async function open(id:string){try{setCheckout(await api('/api/points?orderId='+encodeURIComponent(id)));}catch(e){setError((e as Error).message);}}
  async function buy(pack:Pack){setBusy(true);setError('');try{const requestId=requests.current[pack.id] ||= crypto.randomUUID();const result=await api('/api/points',{packageId:pack.id,requestId});delete requests.current[pack.id];setMessage(result.message);await open(result.orderId);await load();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  async function check(){if(!checkout)return;await open(checkout.order.id);await load();}
  return <div className="container dashboard"><div className="dashboard-head"><div><span className="section-kicker">YXSTAR SHARED POINTS</span><h1>VPN 积分充值</h1><p>宇星商城与 VPN 使用同一个账户、积分余额和积分流水；在任一站点充值，两站均可使用。</p></div><Link className="btn btn-outline" href="/dashboard">会员中心</Link></div>
    {error&&<div role="alert" className="notice notice-error">{error} <Link href="/login">前往登录</Link></div>}{message&&<div role="status" className="notice notice-ok">{message}</div>}
    {data&&<><section className="panel"><h2>共享积分余额：{data.balance}</h2><p>本页采用 VPN 专属充值套餐和收款界面。充值到账统一记入宇星商城共享积分钱包，套餐兑换会同步扣减两站显示的余额。</p><a className="btn btn-outline" href={data.mallPointsUrl} target="_blank" rel="noreferrer">到宇星商城查看共享积分 →</a> <Link href="/docs">共享积分使用说明</Link></section>
    <section className="section-slim" style={{paddingTop:28}}><h2>选择充值套餐</h2><div className="plans-grid">{data.packages.map(p=><article className="plan-card" key={p.id}><h3>{p.name}</h3><strong>{p.points_amount} 积分</strong><p>{p.description}</p><div className="plan-price">¥{Number(p.price).toFixed(2)}</div><button className="btn btn-primary" disabled={busy} onClick={()=>void buy(p)}>创建充值订单</button></article>)}</div>{!data.packages.length&&<p>暂无可购买的 VPN 充值套餐，请由管理员在“积分管理 → VPN积分管理”配置套餐和收款码。</p>}</section>
    {checkout&&<section className="panel"><h2>充值收银台</h2><p>订单 {checkout.order.id} · {checkout.order.name}</p><p>应付 ¥{Number(checkout.order.amount).toFixed(2)}，到账 {checkout.order.points_amount} 共享积分。</p><p>状态：{checkout.order.status==='delivered'?'已到账':checkout.order.status==='closed'?'已关闭':'等待管理员核验'}</p>{checkout.order.status==='pending'&&<><div className="two-col">{checkout.qrs.map((qr,i)=><div key={i}><p>{qr.type==='wechat'?'微信支付':'支付宝'}</p><img src={qr.image_url} alt="对应订单金额的收款二维码" width={220} style={{maxWidth:'100%',height:'auto'}}/></div>)}</div><p>请核对金额后付款。点击查询只刷新审核状态，管理员确认实际收款后积分才会到账。</p></>}<button className="btn btn-primary" onClick={()=>void check()}>查询到账状态</button></section>}
    <div className="two-col"><section className="panel"><h2>VPN 充值订单</h2>{data.orders.map(o=><div className="list-line" key={o.id}><div><strong>{o.name} · {o.points_amount}积分</strong><small>{o.id}</small></div><button className="small-button" onClick={()=>void open(o.id)}>{o.status==='delivered'?'已到账 / 查看':'查看 / 付款'}</button></div>)}</section><section className="panel"><h2>两站共享积分流水</h2>{data.ledger.map((l,i)=><div className="list-line" key={i}><div><strong>{l.kind==='recharge'?'充值到账':l.kind==='welcome'?'初始赠送':'积分消费'} {Number(l.delta)>0?'+':''}{l.delta}</strong><small>{l.created_at}</small></div><span>余额 {l.balance_after}</span></div>)}</section></div></>}
  </div>;
}
