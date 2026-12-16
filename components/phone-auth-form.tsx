"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';

export function PhoneAuthForm({ mode }: { mode: 'login' | 'register' }) {
  const [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [code, setCode] = useState(''), [ref, setRef] = useState('');
  const [countdown, setCountdown] = useState(0), [sending, setSending] = useState(false), [busy, setBusy] = useState(false), [needsEmail, setNeedsEmail] = useState(false), [sentPhone, setSentPhone] = useState(''), [error, setError] = useState(''), [message, setMessage] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => setRef(new URLSearchParams(window.location.search).get('ref') || ''), 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => { if (!countdown) return; const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000); return () => window.clearTimeout(timer); }, [countdown]);
  async function send() {
    if (!/^1\d{10}$/.test(phone)) { setError('请输入正确的11位手机号'); return; }
    setSending(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/auth/send-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || '验证码发送失败');
      if (typeof result.registered !== 'boolean') throw new Error('注册状态读取失败，请重新获取验证码');
      setSentPhone(phone); setNeedsEmail(!result.registered); setEmail(''); setCountdown(60); setMessage(result.message); setCode('');
    } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sentPhone !== phone) { setError('请先获取当前手机号的验证码'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, email: needsEmail ? email : undefined, code, ref }) });
      const result = await response.json();
      if (!response.ok) { if (result.needsEmail) setNeedsEmail(true); throw new Error(result.error || '登录失败'); }
      window.location.assign('/dashboard');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div className="auth-wrap"><div className="auth-art"><span className="section-kicker">CHANGYOU ACCOUNT</span><h1>一个账户，<br/>畅游每个终端。</h1><p>在畅游 VPN 完成手机号验证。已有宇星脉通账户可直接登录，首次使用自动注册。两站显示同一积分余额，VPN 套餐独立按人民币付款。</p></div>
    <section className="auth-form panel"><span className="section-kicker">WELCOME TO CHANGYOU</span><h2>{mode === 'register' ? '注册畅游 VPN' : '登录畅游 VPN'}</h2><p>使用短信验证码登录，无需跳转商城。</p>
      {error && <p className="notice notice-error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}
      <form className="admin-form" onSubmit={submit}>
        <label>手机号<input type="tel" autoComplete="tel" inputMode="numeric" required pattern="1[0-9]{10}" maxLength={11} value={phone} onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 11)); setCode(''); setEmail(''); setNeedsEmail(false); setSentPhone(''); setCountdown(0); setError(''); setMessage(''); }} placeholder="请输入手机号" disabled={busy || sending}/></label>
        <div><label htmlFor="vpn-login-code">短信验证码</label><div className="auth-code-row"><input id="vpn-login-code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6位验证码" disabled={busy || sending || sentPhone !== phone}/><button className="btn btn-outline" type="button" onClick={() => void send()} disabled={busy || sending || countdown > 0}>{sending ? '发送中…' : countdown ? `${countdown}秒后重发` : '获取验证码'}</button></div></div>
        {needsEmail && <label>邮箱（首次注册必填）<input type="email" autoComplete="email" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} placeholder="请输入邮箱" disabled={busy || sending}/></label>}
        <button className="btn btn-primary wide" disabled={busy || sending || sentPhone !== phone || !/^\d{6}$/.test(code) || (needsEmail && !email.trim())}>{busy ? '正在验证…' : sentPhone !== phone ? '请先获取验证码' : needsEmail ? '注册 / 登录' : '登录'}</button>
      </form><p className="tiny">继续即表示同意<Link href="/terms">服务条款</Link>与<Link href="/privacy">隐私政策</Link>。验证码5分钟内有效，请在当前浏览器完成验证。</p><Link href="/">返回 VPN 首页 →</Link>
    </section></div>;
}
