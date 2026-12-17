'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { tutorialPlatforms, tutorialClients, tutorialHref, type TutorialClientId, type TutorialPlatform } from '@/lib/tutorials';
import type { ClientDownload } from '@/lib/client-downloads';
import { ConsoleDialog, ConsoleNotice, consoleRequest } from './console-ui';

type DownloadDraft = Pick<ClientDownload, 'label' | 'architecture' | 'version' | 'url' | 'kind'> & {
  id?: number;
  enabled: boolean;
  sortOrder: number;
};

type Selection = {
  platform: TutorialPlatform;
  client: TutorialClientId;
  item?: ClientDownload;
};

function errorMessage(error: unknown) {
  if (error instanceof TypeError) return '无法连接 VPN 服务，请确认服务仍在运行后重试。';
  if (error instanceof SyntaxError) return '下载配置接口暂时不可用，请稍后重试。';
  return error instanceof Error ? error.message : '下载配置操作失败，请重试。';
}

export function AdminDownloads() {
  const [platform, setPlatform] = useState(tutorialPlatforms[0]);
  const [items, setItems] = useState<ClientDownload[]>([]);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const result = await consoleRequest<{ downloads: ClientDownload[] }>('/api/admin/downloads', undefined, signal);
      if (!Array.isArray(result.downloads)) throw new Error('下载配置返回异常，请重试。');
      if (!signal?.aborted) setItems(result.downloads);
    } catch (error) {
      if (!signal?.aborted) setError(errorMessage(error));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  const unavailable = loading || !!error;
  function edit(client: TutorialClientId, item?: ClientDownload) {
    setMessage('');
    setSelection({ platform, client, item });
  }

  return (
    <section className="panel downloads-admin" id="client-downloads" aria-labelledby="downloads-heading">
      <h2 id="downloads-heading">按教程配置下载地址</h2>
      <p className="download-panel-intro">选择系统，在对应客户端下新增或编辑下载按钮。每种处理器架构可单独配置。</p>

      <div className="download-platforms" role="group" aria-label="教程系统">
        {tutorialPlatforms.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={'console-button' + (platform.id === entry.id ? ' primary' : '')}
            aria-pressed={platform.id === entry.id}
            onClick={() => setPlatform(entry)}
          >
            {entry.name}
          </button>
        ))}
      </div>

      {loading && <p role="status">正在读取下载配置…</p>}
      {error && (
        <div className="download-load-error">
          <ConsoleNotice error={error} />
          <button className="console-button" onClick={() => void load()}>重新加载</button>
        </div>
      )}
      <ConsoleNotice message={message} />

      <div className="download-tutorials" aria-busy={loading}>
        {platform.clients.map((client) => {
          const records = items.filter(item => item.platform === platform.id && item.client === client);
          const visibleCount = records.filter(item => Number(item.enabled) === 1).length;
          const title = platform.name + ' · ' + tutorialClients[client].name;
          const groupId = 'download-group-' + platform.id + '-' + client;
          return (
            <section className="download-tutorial" key={groupId} aria-labelledby={groupId}>
              <div className="download-tutorial-head">
                <div>
                  <h3 id={groupId}>{title}</h3>
                  <span className={'console-status ' + (!unavailable && visibleCount ? 'status-active' : 'status-disabled')}>
                    {loading ? '读取中' : error ? '状态未知' : records.length ? '已显示 ' + visibleCount + ' / ' + records.length : '未配置'}
                  </span>
                </div>
                <div className="download-tutorial-actions">
                  <Link href={tutorialHref(platform.id, client)} target="_blank" rel="noopener noreferrer" className="console-button">
                    查看前台教程 ↗
                  </Link>
                  <button className="console-button primary" disabled={unavailable} onClick={() => edit(client)}>
                    新增下载
                  </button>
                </div>
              </div>

              {!unavailable && records.length > 0 && (
                <div className="console-table-scroll">
                  <table className="console-table" aria-label={title + '下载配置'}>
                    <thead><tr><th scope="col">前台下载按钮</th><th scope="col">架构 / 版本</th><th scope="col">状态</th><th scope="col">操作</th></tr></thead>
                    <tbody>
                      {records.map(item => (
                        <tr key={item.id}>
                          <td>{item.label}</td>
                          <td>{item.architecture}{item.version && <small>{item.version}</small>}</td>
                          <td>{Number(item.enabled) === 1 ? '已显示' : '已隐藏'}</td>
                          <td><button className="console-text-button" onClick={() => edit(client, item)}>编辑</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {selection && (
        <DownloadEditor
          selection={selection}
          onClose={() => setSelection(null)}
          onSaved={() => {
            setSelection(null);
            setMessage('下载配置已保存。刷新对应的前台教程即可查看。');
            void load();
          }}
        />
      )}
    </section>
  );
}

const addressExamples = {
  windows: 'https://download.example.com/client.exe',
  macos: 'https://download.example.com/client.dmg',
  ios: 'https://apps.apple.com/us/app/name/id123456789',
  android: 'https://download.example.com/client.apk',
  ubuntu: 'https://download.example.com/client.deb',
};

function DownloadEditor({ selection, onClose, onSaved }: { selection: Selection; onClose: () => void; onSaved: () => void }) {
  const { platform, client, item } = selection;
  const clientName = tutorialClients[client].name;
  const [draft, setDraft] = useState<DownloadDraft>(() => ({
    id: item ? Number(item.id) : undefined,
    label: item?.label ?? '下载 ' + clientName,
    architecture: item?.architecture ?? (platform.id === 'ios' ? 'universal' : platform.id === 'android' ? 'arm64' : 'x64'),
    version: item?.version ?? '',
    url: item?.url ?? '',
    kind: item?.kind ?? (platform.id === 'ios' ? 'store' : 'installer'),
    enabled: item ? Number(item.enabled) === 1 : true,
    sortOrder: Number(item?.sort_order ?? 0),
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await consoleRequest<{ ok: boolean }>('/api/admin/downloads', {
        ...draft, platform: platform.id, client,
      });
      if (result.ok !== true) throw new Error('保存结果未知，请刷新配置后核对。');
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
    } finally { setBusy(false); }
  }

  return (
    <ConsoleDialog
      title={item ? '编辑下载配置' : '新增下载配置'}
      subtitle={platform.name + ' · ' + clientName}
      busy={busy}
      onClose={onClose}
    >
      <form className="admin-form download-config-form" onSubmit={save}>
        <div className="form-grid">
          <label>按钮名称<input required maxLength={80} value={draft.label} onChange={e => setDraft({ ...draft, label: e.target.value })} /></label>
          <label>架构标识<input required pattern={'[a-zA-Z0-9_\\-]{1,32}'} value={draft.architecture} onChange={e => setDraft({ ...draft, architecture: e.target.value })} placeholder="x64 / arm64 / universal" /></label>
        </div>
        <label>{draft.kind === 'store' ? 'App Store 地址' : '安装包直链'}
          <input type="url" required maxLength={2048} value={draft.url} onChange={e => setDraft({ ...draft, url: e.target.value })} placeholder={addressExamples[platform.id]} />
          {platform.id === 'windows' && <small>支持 EXE、MSI、MSIX，或包含 Windows 安装程序的 ZIP。</small>}
        </label>
        <div className="form-grid">
          <label>版本<input maxLength={40} value={draft.version} onChange={e => setDraft({ ...draft, version: e.target.value })} /></label>
          <label>排序<input required type="number" min={-10000} max={10000} value={draft.sortOrder} onChange={e => setDraft({ ...draft, sortOrder: Number(e.target.value) })} /></label>
        </div>
        <label>前台状态
          <select value={String(draft.enabled)} onChange={e => setDraft({ ...draft, enabled: e.target.value === 'true' })}>
            <option value="true">显示下载按钮</option>
            <option value="false">隐藏下载按钮</option>
          </select>
        </label>
        <ConsoleNotice error={error} />
        <div className="button-row">
          <button className="console-button" type="button" onClick={onClose} disabled={busy}>取消</button>
          <button className="console-button primary" disabled={busy}>{busy ? '保存中…' : '保存下载配置'}</button>
        </div>
      </form>
    </ConsoleDialog>
  );
}
