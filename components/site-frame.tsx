'use client';
import { usePathname } from 'next/navigation';
export function SiteFrame({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const path = usePathname();
  if (path === '/admin' || path?.startsWith('/admin/')) return <>{children}</>;
  return (
    <div className="site-shell">
      {header}
      {children}
      {footer}
    </div>
  );
}
