"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LoginLink, requestLogin } from "./auth-modal";
type Trial = { enabled: boolean; durationDays: number; trafficBytes: number };
export function FreeTrial() {
  const [trial, setTrial] = useState<Trial | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    fetch("/api/trial", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "暂时无法读取试用状态");
        if (!cancelled) setTrial(data);
      }).catch(e => { if (!cancelled) setError(controller.signal.aborted ? "读取超时，请刷新重试" : e.message); })
      .finally(() => clearTimeout(timer));
    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, []);
  async function claim() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/trial", { method: "POST", credentials: "same-origin", signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      if (response.status === 401) { setLoginRequired(true); requestLogin(); }
      if (!response.ok) throw new Error(data.error || "领取失败，请稍后重试");
      window.location.assign("/dashboard");
    } catch (e) { setError(e instanceof Error ? e.message : "领取失败，请稍后重试"); }
    finally { setBusy(false); }
  }
  return <section className="panel narrow trial-panel">
    <span className="tag">{trial ? trial.enabled ? "开放领取" : "暂未开放" : error ? "服务暂不可用" : "正在读取试用状态"}</span>
    <h2 style={{ marginTop: 20 }}>7天免费体验</h2>
    <p>畅游 VPN 与宇星脉通数字服务中心账号互通，已有账号可直接登录，每个账号可领取一次。领取后前往个人中心获取订阅地址，并导入适合设备的客户端。</p>
    <div className="trial-details"><div><strong>7天</strong><span>自领取时起计算</span></div><div><strong>{trial ? (trial.trafficBytes / 1073741824).toLocaleString() : "1"} GiB</strong><span>试用流量额度</span></div><div><strong>1次</strong><span>每个账号领取一次</span></div></div>
    {trial && !trial.enabled && <p>免费体验尚未开放，请留意开放状态，或先查看订阅套餐。</p>}
    {error && <div className="notice notice-error" role="alert">{error}</div>}
    <div className="button-row">{loginRequired ? <LoginLink className="btn btn-primary">前往登录 / 注册 →</LoginLink> : <button className="btn btn-primary" disabled={!trial?.enabled || busy} onClick={claim}>{busy ? "正在领取…" : "领取7天免费体验"}</button>}<Link className="btn btn-outline" href="/plans">查看订阅套餐</Link></div>
    <p className="helper-text" style={{ marginTop: 22 }}>已有有效或排队中的订阅时，请先使用现有套餐。试用到期或流量用尽后结束，重复领取不会再次开通。</p>
  </section>;
}
