"use client";
import Image from 'next/image';
import Link from 'next/link';
import {useCallback,useEffect,useRef,useState} from 'react';
type Checkout={order:{id:string;plan_name:string;amount_cents:number;status:string};qrs:{type:string;image_url:string}[]};
export function CashCheckout({orderId,onClose}:{orderId:string;onClose:()=>void}){
 const [data,setData]=useState<Checkout|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),panel=useRef<HTMLElement>(null);
 const load=useCallback(async()=>{setBusy(true);setError('');try{const r=await fetch('/api/orders?orderId='+encodeURIComponent(orderId),{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'订单读取失败');setData(d);}catch(e){setError((e as Error).message);}finally{setBusy(false);}},[orderId]);
 useEffect(()=>{const timer=window.setTimeout(()=>void load(),0);panel.current?.scrollIntoView({block:'start'});return()=>window.clearTimeout(timer);},[load]);
 return <section className="panel cash-checkout" ref={panel} aria-labelledby="cash-checkout-title"><div className="panel-head"><h2 id="cash-checkout-title">套餐扫码付款</h2><button className="btn btn-outline" onClick={onClose}>关闭收银台</button></div>{error&&<p role="alert" className="notice notice-error">{error}</p>}{!data&&!error&&<p>正在读取现金订单…</p>}{data&&<><p>{data.order.plan_name} · 订单 {data.order.id}</p><p className="cash-checkout-price">应付人民币 <strong>¥{(Number(data.order.amount_cents)/100).toFixed(2)}</strong></p><p>状态：{data.order.status==='paid'?'已核验开通':data.order.status==='pending'?'等待管理员核验实际收款':data.order.status==='rejected'?'已拒绝':'已取消'}</p>{data.order.status==='pending'&&<>{data.qrs.length?<div className="cash-checkout-methods">{data.qrs.map(q=><article key={q.type}><h3>{q.type==='wechat'?'微信支付':'支付宝'}</h3><Image unoptimized src={q.image_url} width={210} height={210} alt={(q.type==='wechat'?'微信':'支付宝')+'订单收款码'}/></article>)}</div>:<p>此历史订单没有收款码快照，请联系管理员确认付款方式。</p>}<p>请核对金额，只使用一种方式支付，切勿重复付款。点击刷新仅查询核验结果，不会自动标记付款或开通。</p><button className="btn btn-primary" disabled={busy} onClick={()=>void load()}>{busy?'查询中…':'已付款，刷新核验状态'}</button></>}<Link className="btn btn-outline" href="/dashboard">查看订阅与订单</Link></>}</section>;
}
