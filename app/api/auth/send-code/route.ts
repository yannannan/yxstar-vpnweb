import { NextResponse } from 'next/server';
import { input, sameOrigin, respondError, privateHeaders } from '@/lib/http';
import { browserToken, phoneNumber, sendLoginCode } from '@/lib/phone-auth';
import { rows } from '@/lib/db';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request), phone = phoneNumber(body.phone);
    const browser = await sendLoginCode(phone, browserToken(request));
    // Match the mall's UI contract only after a successful, rate-limited SMS send.
    const existing = await rows<{ id: number }>('SELECT id FROM users WHERE phone=? LIMIT 1', [phone]);
    const response = NextResponse.json({ ok: true, registered: existing.length > 0, message: '验证码已发送，5分钟内有效' }, { headers: privateHeaders });
    response.cookies.set('vpn_login_browser', browser, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth', maxAge: 3600 });
    return response;
  } catch (error) { return respondError(error); }
}
