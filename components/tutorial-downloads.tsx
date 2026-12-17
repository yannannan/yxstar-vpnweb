"use client";
import { useEffect, useState } from 'react';
import type { ClientDownload } from '@/lib/client-downloads';

export function TutorialDownloads({ platform, client }: { platform: string; client: string }) {
  const [state, setState] = useState<{ downloads: ClientDownload[]; error?: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/downloads?platform=${platform}&client=${client}`, { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.downloads)) throw new Error('下载配置暂不可用');
        return result;
      })
      .then(result => { if (!controller.signal.aborted) setState(result); })
      .catch(() => {
        if (!controller.signal.aborted) setState({ downloads: [], error: '暂时无法读取下载地址，请刷新页面重试。' });
      });
    return () => controller.abort();
  }, [platform, client]);
  const hasWindowsZip = platform === 'windows' && state?.downloads.some(item => /\.zip$/i.test(decodeURIComponent(new URL(item.url).pathname)));
  return <aside className="tutorial-downloads" aria-label="软件下载" aria-live="polite">
    <span className="download-kicker">DOWNLOAD CLIENT</span><h3>{client === 'apple-id' ? 'Apple 账户准备' : client === 'pptp' ? '系统连接说明' : '下载对应客户端'}</h3>
    {!state ? <p>正在读取下载地址…</p> : state.error ? <p role="status">{state.error}</p> : state.downloads.length ? <>
      <div className="download-buttons">{state.downloads.map(item => <a className="btn btn-primary" href={item.url} key={item.id} download={item.kind === 'installer' || undefined} rel="noreferrer" target={item.kind === 'store' ? '_blank' : undefined}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>{item.label}</a>)}</div>
      <p>{state.downloads.map(item => `${item.architecture}${item.version ? ' · '+item.version : ''}`).join(' / ')}<br/>{platform === 'ios' ? 'iPhone / iPad 通过 App Store 安装。' : '选择适合设备架构的安装包，点击直接下载。'}{hasWindowsZip && ' ZIP 安装包下载后，先解压再运行安装程序。'}</p>
    </> : <p>{client === 'pptp' ? 'PPTP 是系统连接协议，没有通用客户端安装包。适用条件见下方教程。' : client === 'apple-id' ? 'Apple 账户无需下载软件。安装 VPN 客户端请查看 Karing 教程。' : '安装包直链暂未配置，可由管理员在 VPN 后台添加。'}{client === 'anyconnect' && ' Cisco 安装包需向网关管理员获取；官方安装渠道见下方教程。'}</p>}
  </aside>;
}
