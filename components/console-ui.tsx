'use client';
import { useEffect, useRef } from 'react';
import { requestLogin } from './auth-modal';
import { refreshAccount } from '@/lib/account-client';

export type AdminRow = Record<string, string | number | null>;
export const money = (value: unknown) =>
  '¥' +
  (Number(value || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const volume = (value: unknown) => {
  const gib = Number(value || 0) / 1073741824;
  return gib >= 1024 ? (gib / 1024).toFixed(2) + ' TiB' : gib.toFixed(1) + ' GiB';
};
export function dateTime(value: unknown) {
  if (!value) return '—';
  const text = String(value),
    date = new Date(text.includes('T') ? text : text.replace(' ', 'T') + 'Z');
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
}
export const stateLabels: Record<string, string> = {
  pending: '待核验',
  paid: '已核验',
  rejected: '已拒绝',
  cancelled: '已取消',
  active: '使用中',
  queued: '待生效',
  expired: '已到期',
  exhausted: '已用尽',
  disabled: '已停用',
};
export function StatusPill({ status }: { status: unknown }) {
  const value = String(status || '');
  return <span className={'console-status status-' + value}>{stateLabels[value] || value || '—'}</span>;
}
const paths: Record<string, string> = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6',
  plans: 'M4 6h16v14H4zM7 3v6M17 3v6M4 11h16M8 15h3',
  payments: 'M3 5h18v14H3zM3 10h18M6 15h4',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  subscriptions: 'M8 3H4v18h16V3h-4M9 2h6v4H9zM8 11h8M8 15h6',
  nodes: 'M12 3v5M5 21v-5h14v5M12 16v-5M8 8h8v4H8zM3 21h4M17 21h4',
  trial: 'M12 3v3M7 3h10M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 9v5l3 2',
  downloads: 'M12 3v12M7 10l5 5 5-5M4 16v5h16v-5',
  audit: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  refresh: 'M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  close: 'm6 6 12 12M6 18 18 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
};
export function ConsoleIcon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] || paths.overview} />
    </svg>
  );
}
export async function consoleRequest<T>(url: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  const result = await response.json();
  if (response.status === 401) requestLogin();
  if (response.status === 403) void refreshAccount();
  if (!response.ok) throw new Error(result.error || result.message || '请求失败，请重试');
  return result as T;
}
export function ConsoleEmpty({ text = '暂无数据', hint }: { text?: string; hint?: string }) {
  return (
    <div className="console-empty">
      <ConsoleIcon name="subscriptions" size={32} />
      <h3>{text}</h3>
      {hint && <p>{hint}</p>}
    </div>
  );
}
export function ConsoleNotice({ error, message }: { error?: string; message?: string }) {
  return (
    <>
      {error && (
        <div className="console-notice error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="console-notice success" role="status">
          {message}
        </div>
      )}
    </>
  );
}
export function ConsoleDialog({
  title,
  subtitle,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current,
      previous = document.activeElement as HTMLElement | null,
      overflow = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      node?.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      className="console-dialog"
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const r = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        )
          onClose();
      }}
    >
      <div className="console-dialog-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button
          type="button"
          className="console-icon-button"
          aria-label="关闭窗口"
          disabled={busy}
          onClick={onClose}
        >
          <ConsoleIcon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
