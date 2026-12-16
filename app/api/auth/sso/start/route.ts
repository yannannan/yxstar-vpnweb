import { NextResponse } from 'next/server';
// Saved links stay local; the mall backend is no longer called.
export function GET(request: Request) {
  const target = new URL('/login', request.url), ref = new URL(request.url).searchParams.get('ref');
  if (ref && /^[A-Z0-9]{16}$/.test(ref)) target.searchParams.set('ref', ref);
  return NextResponse.redirect(target, { headers: { 'Cache-Control': 'no-store' } });
}
