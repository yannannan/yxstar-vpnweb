import { NextResponse } from 'next/server';
import { ApiError, input, sameOrigin, respondError, privateHeaders } from '@/lib/http';
import { browserToken, verifyLogin } from '@/lib/phone-auth';
import { issueSession } from '@/lib/auth';
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const body = await input(request), response = NextResponse.json({ ok: true, redirect: '/dashboard' }, { headers: privateHeaders });
    await verifyLogin(body, browserToken(request), (id, conn) => issueSession(id, response, conn));
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) return NextResponse.json({ error: error.message, needsEmail: true }, { status: 422, headers: privateHeaders });
    return respondError(error);
  }
}
