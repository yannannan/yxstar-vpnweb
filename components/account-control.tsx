'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { useAccount, refreshAccount, signOutAccount } from '@/lib/account-client';
import { defaultAvatar } from '@/lib/account-types';
import { LoginLink } from './auth-modal';

export function UserAvatar({ src, name, size = 36 }: { src?: string; name: string; size?: number }) {
  return (
    // Private avatars and local previews use the browser's image request.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="user-avatar"
      src={src || defaultAvatar}
      alt={name + '的头像'}
      width={size}
      height={size}
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== defaultAvatar)
          event.currentTarget.src = defaultAvatar;
      }}
    />
  );
}
export function AccountControl({ compact = false }: { compact?: boolean }) {
  const { account, loading, error } = useAccount(),
    user = account?.user;
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const container = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    id = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', keydown);
    };
  }, [open]);
  async function logout() {
    setBusy(true);
    setMessage('');
    try {
      await signOutAccount();
      window.location.assign('/');
    } catch (e) {
      setMessage((e as Error).message);
      setBusy(false);
    }
  }
  if (!account && loading)
    return (
      <span className="account-loading" role="status" aria-label="正在读取账户">
        <i />
        <i />
      </span>
    );
  if (!account && error)
    return (
      <button className="account-retry" onClick={() => void refreshAccount()}>
        账户读取失败 · 重试
      </button>
    );
  if (!account?.authenticated || !user)
    return (
      <div className="nav-actions">
        <Link className="nav-account" href="/dashboard">
          个人中心
        </Link>
        <LoginLink className="nav-cta">
          登录/注册 <span aria-hidden="true">↗</span>
        </LoginLink>
      </div>
    );
  const points =
    error || account.pointsBalance === null ? '—' : account.pointsBalance.toLocaleString('zh-CN');
  return (
    <div
      className={'account-control' + (compact ? ' compact' : '')}
      ref={container}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      {!compact && (
        <Link href="/points" className="account-balance">
          <span>共享积分</span>
          <b>{points}</b>
        </Link>
      )}
      <button
        className="account-trigger"
        ref={trigger}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={id}
        aria-label="打开个人账户菜单"
      >
        <UserAvatar src={user.avatarUrl} name={user.nickname} />
        <span>{user.nickname}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="account-dropdown" id={id} aria-label="个人账户">
          <div className="account-identity">
            <UserAvatar src={user.avatarUrl} name={user.nickname} size={44} />
            <div>
              <b>{user.nickname}</b>
              <small>{user.maskedPhone}</small>
            </div>
          </div>
          <Link className="account-dropdown-balance" href="/points" onClick={() => setOpen(false)}>
            <span>共享积分余额</span>
            <b>{points}</b>
          </Link>
          {(error || account.pointsMessage) && (
            <button className="account-retry" onClick={() => void refreshAccount()}>
              积分读取失败，点击重试
            </button>
          )}
          <nav aria-label="账户功能">
            <Link href="/dashboard" onClick={() => setOpen(false)}>
              个人中心 <span>→</span>
            </Link>
            <Link href="/account" onClick={() => setOpen(false)}>
              账号资料 <span>→</span>
            </Link>
            <Link href="/points" onClick={() => setOpen(false)}>
              积分与明细 <span>→</span>
            </Link>
            {user.role === 'admin' && (
              <Link href="/admin" onClick={() => setOpen(false)}>
                管理后台 <span>↗</span>
              </Link>
            )}
          </nav>
          <button className="account-logout" onClick={() => void logout()} disabled={busy}>
            {busy ? '正在退出…' : '退出登录'}
          </button>
          {message && <p role="alert">{message}</p>}
        </div>
      )}
    </div>
  );
}
