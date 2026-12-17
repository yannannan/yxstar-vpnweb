'use client';
import { useEffect, useSyncExternalStore } from 'react';
import type { Account } from './account-types';
type State = { account: Account | null; loading: boolean; error: string };
const initial: State = { account: null, loading: true, error: '' };
let state = initial,
  updated = 0,
  revision = 0,
  running: Promise<void> | null = null,
  again = false,
  mounts = 0;
const listeners = new Set<() => void>();
function publish(next: State) {
  state = next;
  for (const listener of listeners) listener();
}
export function refreshAccount(force = true) {
  if (!force && Date.now() - updated < 30000) return Promise.resolve();
  if (running) {
    if (force) again = true;
    return running;
  }
  const current = revision;
  publish({ ...state, loading: true, error: '' });
  running = (async () => {
    try {
      const response = await fetch('/api/account', { cache: 'no-store', credentials: 'same-origin' });
      const data = (await response.json()) as Account & { error?: string };
      if (!response.ok || typeof data.authenticated !== 'boolean')
        throw new Error(data.error || '账户读取失败');
      if (current === revision) {
        updated = Date.now();
        publish({ account: data, loading: false, error: '' });
      }
    } catch (error) {
      if (current === revision)
        publish({
          account: state.account ? { ...state.account, pointsBalance: null } : null,
          loading: false,
          error: (error as Error).message,
        });
    } finally {
      running = null;
      if (again) {
        again = false;
        void refreshAccount();
      }
    }
  })();
  return running;
}
export function notifyAccountChanged() {
  revision++;
  updated = 0;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('vpn:account-changed'));
    try {
      localStorage.setItem('vpn-account-event', `${Date.now()}:${Math.random()}`);
    } catch {
      /* Session cookies remain authoritative. */
    }
  }
}
export function expireAccount() {
  revision++;
  updated = Date.now();
  publish({ account: { authenticated: false, user: null, pointsBalance: null }, loading: false, error: '' });
}
export async function signOutAccount() {
  const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  if (!response.ok) throw new Error('退出失败，请重试');
  revision++;
  updated = Date.now();
  publish({ account: { authenticated: false, user: null, pointsBalance: null }, loading: false, error: '' });
  notifyAccountChanged();
}
const changed = () => {
  void refreshAccount();
};
const focused = () => {
  if (document.visibilityState === 'visible') void refreshAccount(false);
};
const storage = (event: StorageEvent) => {
  if (event.key === 'vpn-account-event') {
    revision++;
    updated = 0;
    changed();
  }
};
export function useAccount() {
  const result = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
    () => initial,
  );
  useEffect(() => {
    if (mounts++ === 0) {
      void refreshAccount(false);
      window.addEventListener('vpn:account-changed', changed);
      window.addEventListener('focus', focused);
      window.addEventListener('storage', storage);
      document.addEventListener('visibilitychange', focused);
    }
    return () => {
      if (--mounts === 0) {
        window.removeEventListener('vpn:account-changed', changed);
        window.removeEventListener('focus', focused);
        window.removeEventListener('storage', storage);
        document.removeEventListener('visibilitychange', focused);
      }
    };
  }, []);
  return result;
}
