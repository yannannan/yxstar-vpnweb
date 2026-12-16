"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export function PhoneAuthForm({ onSuccess, onDismiss }: { onSuccess: () => void; onDismiss: () => void }) {
  const [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [code, setCode] = useState(''), [ref, setRef] = useState('');
  const [countdown, setCountdown] = useState(0), [sending, setSending] = useState(false), [busy, setBusy] = useState(false), [needsEmail, setNeedsEmail] = useState(false), [sentPhone, setSentPhone] = useState(''), [error, setError] = useState(''), [message, setMessage] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => setRef(new URLSearchParams(window.location.search).get('ref') || ''), 0); return () => window.clearTimeout(timer); }, []);
  useEffect(() => { if (!countdown) return; const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000); return () => window.clearTimeout(timer); }, [countdown]);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  async function authenticate(kind: 'send-code' | 'verify') {
    if (request.current || (kind === 'send-code' && countdown > 0)) return;
    if (!/^1\d{10}$/.test(phone)) { setError('请输入正确的11位手机号'); return; }
    if (kind === 'verify') {
      if (sentPhone !== phone) { setError('请先获取当前手机号的验证码'); return; }
      if (!/^\d{6}$/.test(code)) { setError('请输入6位短信验证码'); return; }
      if (needsEmail && (email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) { setError('首次注册请填写正确的邮箱'); return; }
    }
    const controller = new AbortController(); request.current = controller;
    if (kind === 'send-code') setSending(true); else setBusy(true);
    setError(''); setMessage('');
    try {
      const response = await fetch(`/api/auth/${kind}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify(kind === 'send-code' ? { phone } : { phone, code, ...(needsEmail ? { email: email.trim() } : {}), ref }) });
      const result = await response.json();
      if (controller.signal.aborted) return;
      if (result.needsEmail || result.registrationRequired) setNeedsEmail(true);
      if (!response.ok || result.ok !== true) throw new Error(result.error || result.message || '登录请求失败，请重试');
      if (kind === 'send-code') {
        if (typeof result.registered !== 'boolean') throw new Error('注册状态读取失败，请重新获取验证码');
        setSentPhone(phone); setNeedsEmail(!result.registered); if (result.registered) setEmail('');
        setCountdown(60); setMessage(result.message || '验证码已发送，请查收短信');
        setCode(result.fallback === true && typeof result.demoCode === 'string' && /^\d{6}$/.test(result.demoCode) ? result.demoCode : '');
      } else onSuccess();
    } catch (e) { if (!controller.signal.aborted) setError((e as Error).message || '网络异常，请重试'); }
    finally { if (request.current === controller) request.current = null; if (!controller.signal.aborted) { setSending(false); setBusy(false); } }
  }
  function submit(event: React.FormEvent) { event.preventDefault(); void authenticate('verify'); }
  function changePhone(value: string) {
    request.current?.abort(); request.current = null; setBusy(false); setSending(false);
    setPhone(value.replace(/\D/g, '').slice(0, 11)); setCode(''); setEmail(''); setNeedsEmail(false); setSentPhone(''); setCountdown(0); setError(''); setMessage('');
  }
  return <section className="auth-form vpn-modal-form"><div className="vpn-modal-heading"><span className="brand-icon" aria-hidden="true">✦</span><h2 id="vpn-auth-title">手机号登录 / 注册</h2><p>获取验证码后自动识别登录或注册</p></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}
      <form className="admin-form" onSubmit={submit}>
        <label>登录手机号<div className="vpn-phone-row"><span aria-hidden="true">+86</span><input type="tel" autoComplete="tel" inputMode="numeric" required pattern="1[0-9]{10}" maxLength={11} value={phone} onChange={e => changePhone(e.target.value)} placeholder="请输入手机号" disabled={busy || sending}/></div></label>
        <div><label htmlFor="vpn-login-code">短信验证码</label><div className="auth-code-row"><input id="vpn-login-code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6位验证码" disabled={busy || sending || sentPhone !== phone}/><button className="btn btn-outline" type="button" onClick={() => void authenticate('send-code')} disabled={busy || sending || countdown > 0 || !/^1\d{10}$/.test(phone)}>{sending ? '发送中…' : countdown ? `${countdown}秒后重发` : '获取验证码'}</button></div></div>
        {needsEmail && <label>邮箱（首次注册必填）<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="请输入邮箱" disabled={busy || sending}/></label>}
        <button className="btn btn-primary wide" disabled={busy || sending || sentPhone !== phone || !/^\d{6}$/.test(code) || (needsEmail && !email.trim())}>{busy ? '正在验证…' : sentPhone !== phone ? '请先获取验证码' : needsEmail ? '注册 / 登录' : '登录'}</button>
      </form><p className="tiny">继续即表示同意<Link href="/terms" onClick={onDismiss}>服务条款</Link>与<Link href="/privacy" onClick={onDismiss}>隐私政策</Link>。验证码5分钟内有效，请在当前浏览器完成验证。</p>
    </section>;
}
