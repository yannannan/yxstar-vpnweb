import { NextResponse } from 'next/server';
import { input, sameOrigin, respondError, privateHeaders } from '@/lib/http';
import { browserToken, sendLoginCode } from '@/lib/phone-auth';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request), browser = await sendLoginCode(body.phone, browserToken(request));
    const response = NextResponse.json({ ok: true, message: '验证码已发送，5分钟内有效' }, { headers: privateHeaders });
    response.cookies.set('vpn_login_browser', browser, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth', maxAge: 3600 });
    return response;
  } catch (error) { return respondError(error); }
}
