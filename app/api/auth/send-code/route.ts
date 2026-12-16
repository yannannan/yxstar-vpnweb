import { NextResponse } from 'next/server';
import { input, sameOrigin, privateHeaders } from '@/lib/http';
import { authError } from '@/lib/auth-response';
import { browserToken, phoneNumber, sendLoginCode } from '@/lib/phone-auth';
import { rows } from '@/lib/db';
import { localSmsDemoAllowed } from '@/lib/sms-gateway';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request), phone = phoneNumber(body.phone);
    const delivery = await sendLoginCode(phone, browserToken(request), localSmsDemoAllowed(request));
    // Match the mall's UI contract only after a successful, rate-limited SMS send.
    const existing = await rows<{ id: number }>('SELECT id FROM users WHERE phone=? LIMIT 1', [phone]);
    const response = NextResponse.json({ ok: true, registered: existing.length > 0, message: delivery.message, ...(delivery.fallback ? { fallback: true, demoCode: delivery.demoCode } : {}) }, { headers: privateHeaders });
    response.cookies.set('vpn_login_browser', delivery.browser, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth', maxAge: 3600 });
    return response;
  } catch (error) { return authError(error); }
}
