"use client";
import { useEffect, useState } from 'react';
import { tutorialPlatforms, tutorialClients } from '@/lib/tutorials';
import { ConsoleDialog } from './console-ui';
import { requestLogin } from './auth-modal';
import { refreshAccount } from '@/lib/account-client';
import type { ClientDownload } from '@/lib/client-downloads';

const fresh = () => ({ id: undefined as number | undefined, platform: 'windows', client: 'clash', label: '下载 Windows x64', architecture: 'x64', version: '', kind: 'installer', url: '', enabled: true, sortOrder: 0 });
export function AdminDownloads() {
  const [editorOpen,setEditorOpen]=useState(false),[platformFilter,setPlatformFilter]=useState('');
  const [items, setItems] = useState<ClientDownload[]>([]), [draft, setDraft] = useState(fresh), [error, setError] = useState(''), [message, setMessage] = useState(''), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  async function load() {
    try { const response = await fetch('/api/admin/downloads', { cache: 'no-store' }); const result = await response.json(); if(response.status===401)requestLogin();if(response.status===403)void refreshAccount();if (!response.ok) throw new Error(result.error); setItems(result.downloads); }
    catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/admin/downloads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) });
      if (response.status === 401) requestLogin();
      if (response.status === 403) void refreshAccount();
      const result = await response.json(); if (!response.ok) throw new Error(result.error);
      setDraft(fresh()); setEditorOpen(false); setMessage('下载配置已保存，教程页刷新后生效。'); await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const platform = tutorialPlatforms.find(p => p.id === draft.platform)!;
  return <section className="panel downloads-admin" id="client-downloads"><div className="panel-head"><div><span className="section-kicker">SOFTWARE DOWNLOADS</span><h2>教程软件下载配置</h2></div><button className="btn btn-outline" disabled={busy} onClick={() => { setDraft(fresh()); setMessage(''); setError(''); setEditorOpen(true); }}>＋ 新增下载</button></div>
    <p>为每个系统、客户端和架构配置安装包直链。Windows 使用 EXE/MSI，Mac 使用 DMG/PKG，安卓使用 APK，Ubuntu 使用 DEB/AppImage。iOS 使用 App Store 应用链接。支持你的文件服务器或官方安装包，不能填写源码、项目首页或发布列表。</p>
    {error && <p className="notice notice-error" role="alert">{error}</p>}{message && <p className="notice" role="status">{message}</p>}
    <div className="download-list-filter"><label>系统筛选<select value={platformFilter} onChange={e=>setPlatformFilter(e.target.value)}><option value="">全部系统</option>{tutorialPlatforms.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><span>共 {items.filter(item=>!platformFilter||item.platform===platformFilter).length} 条下载配置</span></div>
    {editorOpen && <ConsoleDialog title={draft.id?"编辑下载配置":"新增下载配置"} subtitle="填写对应客户端的成品安装包直链。" busy={busy} onClose={()=>setEditorOpen(false)}><form className="admin-form download-config-form" onSubmit={save}>
      <div className="form-grid"><label>系统<select value={draft.platform} onChange={e => { const p = tutorialPlatforms.find(p => p.id === e.target.value)!; setDraft({ ...draft, platform: p.id, client: p.clients[0], kind: p.id === 'ios' ? 'store' : 'installer' }); }}>{tutorialPlatforms.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>客户端<select value={draft.client} onChange={e => setDraft({ ...draft, client: e.target.value })}>{platform.clients.map(c => <option key={c} value={c}>{tutorialClients[c].name}</option>)}</select></label></div>
      <div className="form-grid"><label>按钮名称<input required maxLength={80} value={draft.label} onChange={e => setDraft({ ...draft, label: e.target.value })} placeholder="下载 Windows x64"/></label><label>架构标识<input required pattern="[a-zA-Z0-9_-]{1,32}" value={draft.architecture} onChange={e => setDraft({ ...draft, architecture: e.target.value })} placeholder="x64 / arm64 / universal"/></label></div>
      <div className="form-grid"><label>版本<input maxLength={40} value={draft.version} onChange={e => setDraft({ ...draft, version: e.target.value })}/></label><label>入口类型<select value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value })}><option value="installer">安装包直链</option><option value="store">App Store</option></select></label></div>
      <label>下载地址<input type="url" required maxLength={2048} value={draft.url} onChange={e => setDraft({ ...draft, url: e.target.value })} placeholder="https://download.example.com/client.exe"/></label>
      <div className="form-grid"><label>排序<input type="number" min={-10000} max={10000} required value={draft.sortOrder} onChange={e => setDraft({ ...draft, sortOrder: Number(e.target.value) })}/></label><label>状态<select value={String(draft.enabled)} onChange={e => setDraft({ ...draft, enabled: e.target.value === 'true' })}><option value="true">显示下载按钮</option><option value="false">隐藏下载按钮</option></select></label></div>
      <div className="button-row"><button className="btn btn-primary" disabled={busy}>{busy ? '保存中…' : draft.id ? '保存修改' : '新增下载配置'}</button>{draft.id && <button className="btn btn-outline" type="button" disabled={busy} onClick={() => setEditorOpen(false)}>取消编辑</button>}</div>
    </form></ConsoleDialog>}
    <div className="table-scroll"><table><thead><tr><th>系统 / 客户端</th><th>下载按钮</th><th>架构 / 版本</th><th>状态</th><th>操作</th></tr></thead><tbody>{items.filter(item=>!platformFilter||item.platform===platformFilter).map(item => <tr key={item.id}><td>{tutorialPlatforms.find(p => p.id === item.platform)?.name}<small>{tutorialClients[item.client as keyof typeof tutorialClients]?.name}</small></td><td>{item.label}</td><td>{item.architecture}<small>{item.version || '未标注版本'}</small></td><td>{item.enabled ? '已显示' : '已隐藏'}</td><td><button className="small-button" disabled={busy} onClick={() => { setDraft({ id: Number(item.id), platform: item.platform, client: item.client, label: item.label, architecture: item.architecture, version: item.version, kind: item.kind, url: item.url, enabled: Boolean(item.enabled), sortOrder: item.sort_order }); setMessage(''); setError(''); setEditorOpen(true); }}>编辑</button></td></tr>)}</tbody></table>{loading ? <p>加载下载配置…</p> : !items.length && <p>尚未配置下载地址，可在上方新增或执行安装包示例 SQL。</p>}</div>
  </section>;
}
