"use client";
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react';
import { PhoneAuthForm } from './phone-auth-form';
import { useAccount, notifyAccountChanged, expireAccount } from '@/lib/account-client';

const loginEvent = 'vpn:auth-required';
export function requestLogin() { expireAccount(); window.dispatchEvent(new Event(loginEvent)); }

export function LoginLink({children,className}:{children:ReactNode;className?:string}) {
  const {account} = useAccount();
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); requestLogin();
  }
  if(account?.authenticated)return null;
  return <Link href="/?auth=1" className={className} onClick={open} aria-haspopup="dialog">{children}</Link>;
}

export function AuthModalProvider({children}:{children:ReactNode}) {
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const previousFocus=useRef<HTMLElement|null>(null);
  const dismiss=useCallback(()=>setOpen(false),[]);
  useEffect(()=>{
    const show=()=>setOpen(true);
    window.addEventListener(loginEvent,show);
    const url=new URL(window.location.href);
    if(url.searchParams.get('auth')==='1'){
      url.searchParams.delete('auth');
      window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
      show();
    }
    return ()=>window.removeEventListener(loginEvent,show);
  },[]);
  useEffect(()=>{
    const node=dialog.current;
    if(!node)return;
    if(open&&!node.open){
      previousFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
      node.showModal();
      node.querySelector<HTMLInputElement>('input[type="tel"]')?.focus();
    }
    if(!open&&node.open){node.close();previousFocus.current?.focus();}
    if(open){const old=document.body.style.overflow;document.body.style.overflow='hidden';return ()=>{document.body.style.overflow=old;};}
  },[open]);
  function success(){notifyAccountChanged();dismiss();window.location.reload();}
  return <>{children}<dialog ref={dialog} className="vpn-auth-dialog" aria-labelledby="vpn-auth-title" onCancel={event=>{event.preventDefault();dismiss();}} onClick={event=>{if(event.target===event.currentTarget)dismiss();}}>
    {open&&<div className="vpn-auth-dialog-content"><button type="button" className="vpn-modal-close" aria-label="关闭登录弹窗" onClick={dismiss}>×</button><PhoneAuthForm onSuccess={success} onDismiss={dismiss}/></div>}
  </dialog></>;
}
