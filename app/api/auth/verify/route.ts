import { NextResponse } from 'next/server';
import { input, sameOrigin, privateHeaders } from '@/lib/http';
import { authError } from '@/lib/auth-response';
import { browserToken, verifyLogin } from '@/lib/phone-auth';
import { issueSession } from '@/lib/auth';
import { localSmsDemoAllowed } from '@/lib/sms-gateway';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request), response = NextResponse.json({ ok: true, redirect: '/dashboard' }, { headers: privateHeaders });
    await verifyLogin(body, browserToken(request), (id, conn) => issueSession(id, response, conn), localSmsDemoAllowed(request));
    return response;
  } catch (error) {
    return authError(error);
  }
}
