import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { consoleData } from '@/lib/admin-console';
import { respondError, privateHeaders } from '@/lib/http';
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return NextResponse.json(await consoleData(new URL(request.url)), { headers: privateHeaders });
  } catch (error) {
    return respondError(error);
  }
}
