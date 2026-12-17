'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useAccount, refreshAccount, notifyAccountChanged } from '@/lib/account-client';
import { defaultAvatar, type AccountUser } from '@/lib/account-types';
import { LoginLink, requestLogin } from './auth-modal';
import { UserAvatar } from './account-control';

export function AccountProfile() {
  const { account, loading, error } = useAccount(),
    [message, setMessage] = useState('');
  if (!account && loading)
    return (
      <main className="container profile-main">
        <p role="status">正在读取账号资料…</p>
      </main>
    );
  if (!account && error)
    return (
      <main className="container profile-main">
        <p role="alert">{error}</p>
        <button className="btn btn-primary" onClick={() => void refreshAccount()}>
          重试
        </button>
      </main>
    );
  if (!account?.authenticated || !account.user)
    return (
      <main className="container profile-main">
        <section className="panel">
          <h1>账号资料</h1>
          <p>登录后查看并管理你的宇星脉通共享账户。</p>
          <LoginLink className="btn btn-primary">登录 / 注册</LoginLink>
        </section>
      </main>
    );
  const user = account.user;
  return (
    <main className="container profile-main">
      <div className="dashboard-head">
        <div>
          <span className="section-kicker">YOUR ACCOUNT</span>
          <h1>账号资料</h1>
          <p>与宇星脉通数字服务中心同步的个人资料。</p>
        </div>
        <Link className="btn btn-outline" href="/dashboard">
          返回个人中心
        </Link>
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      <div className="profile-layout">
        <aside className="panel profile-summary">
          <UserAvatar src={user.avatarUrl} name={user.nickname} size={88} />
          <h2>{user.nickname}</h2>
          <p>{user.maskedPhone}</p>
          <span className="profile-role">{user.permissionName}</span>
          <dl>
            <div>
              <dt>共享积分</dt>
              <dd>
                {account.pointsBalance === null ? '暂不可用' : account.pointsBalance.toLocaleString('zh-CN')}
              </dd>
            </div>
            <div>
              <dt>注册时间</dt>
              <dd>{user.createdAt ? new Date(user.createdAt).toLocaleDateString('zh-CN') : '—'}</dd>
            </div>
          </dl>
          <Link href="/points">查看积分明细 →</Link>
        </aside>
        <section className="panel profile-editor">
          <div className="panel-head">
            <div>
              <h2>基本资料</h2>
              <p>头像、昵称和邮箱保存后，两站使用同一份资料。</p>
            </div>
            <button className="small-button" onClick={() => void refreshAccount()}>
              刷新资料
            </button>
          </div>
          {account.profileReady === false ? (
            <p className="notice notice-error">共享用户资料表尚未就绪，请联系管理员初始化。</p>
          ) : (
            <ProfileEditor
              key={`${user.id}:${user.avatarUrl}:${user.nickname}:${user.email}`}
              user={user}
              onSaved={() => {
                setMessage('资料已保存，已同步共享账户。');
                notifyAccountChanged();
              }}
            />
          )}
        </section>
      </div>
    </main>
  );
}
function ProfileEditor({ user, onSaved }: { user: AccountUser; onSaved: () => void }) {
  const [nickname, setNickname] = useState(user.nickname),
    [email, setEmail] = useState(user.email),
    [preview, setPreview] = useState(user.avatarUrl);
  const [avatar, setAvatar] = useState<{ data: string; mime: string }>(),
    [removeAvatar, setRemove] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function image(file?: File) {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('请选择10MB以内的JPG或PNG，保存前会压缩为头像');
      return;
    }
    try {
      const bitmap = await createImageBitmap(file),
        size = Math.min(bitmap.width, bitmap.height),
        canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const context = canvas.getContext('2d');
      if (!context) throw Error('当前浏览器无法处理图片');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 512, 512);
      context.drawImage(
        bitmap,
        (bitmap.width - size) / 2,
        (bitmap.height - size) / 2,
        size,
        size,
        0,
        0,
        512,
        512,
      );
      bitmap.close();
      const url = canvas.toDataURL('image/jpeg', 0.85);
      setAvatar({ data: url.split(',')[1], mime: 'image/jpeg' });
      setPreview(url);
      setRemove(false);
    } catch {
      setError('图片无法读取，请重新选择JPG或PNG');
    }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, email, ...(avatar ? { avatar } : {}), removeAvatar }),
      });
      if (response.status === 401) {
        requestLogin();
        return;
      }
      const result = await response.json();
      if (!response.ok || !result.ok) throw Error(result.error || '保存失败');
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="admin-form" onSubmit={save}>
      <div className="profile-avatar-field">
        <UserAvatar src={preview} name={nickname} size={76} />
        <div>
          <label className="profile-upload">
            选择头像
            <input
              type="file"
              accept="image/png,image/jpeg"
              disabled={busy}
              onChange={(event) => void image(event.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            className="profile-remove"
            disabled={busy}
            onClick={() => {
              setAvatar(undefined);
              setRemove(true);
              setPreview(defaultAvatar);
            }}
          >
            恢复默认头像
          </button>
          <small>JPG / PNG，自动裁为方形并压缩。</small>
        </div>
      </div>
      <div className="form-grid">
        <label>
          账号昵称
          <input
            required
            value={nickname}
            maxLength={32}
            disabled={busy}
            onChange={(e) => setNickname(e.target.value)}
          />
        </label>
        <label>
          登录手机号
          <input readOnly value={user.phone} />
          <small>当前手机号用于登录验证。</small>
        </label>
      </div>
      <label>
        联系邮箱
        <input
          type="email"
          required
          maxLength={254}
          value={email}
          disabled={busy}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="notice notice-error">
          {error}
        </p>
      )}
      <div className="profile-save">
        <p>资料修改不影响你的积分余额和订阅权益。</p>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? '正在保存…' : '保存资料'}
        </button>
      </div>
    </form>
  );
}
