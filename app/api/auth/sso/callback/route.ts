import { NextResponse } from 'next/server';
export function GET(request: Request) {
  const response = NextResponse.redirect(new URL('/login', request.url), { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  response.cookies.set('vpn_sso_flow', '', { path: '/api/auth/sso', maxAge: 0, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  return response;
}
