import { NextResponse } from 'next/server';
import { readAccount, saveProfile, accountHeaders } from '@/lib/account-service';
import { sameOrigin, input, respondError } from '@/lib/http';
export async function GET(request: Request) {
  try {
    return NextResponse.json(await readAccount(request), { headers: accountHeaders });
  } catch (error) {
    return respondError(error);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    await saveProfile(request, await input(request, 1500000));
    return NextResponse.json({ ok: true }, { headers: accountHeaders });
  } catch (error) {
    return respondError(error);
  }
}
