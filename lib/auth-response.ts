import { NextResponse } from 'next/server';
import { ApiError, privateHeaders, respondError } from './http';

export async function authError(error: unknown) {
  const response = respondError(error), result = await response.json() as { error: string };
  const registrationRequired = error instanceof ApiError && error.status === 422;
  return NextResponse.json({ ...result, message: result.error, ...(registrationRequired ? { needsEmail: true, registrationRequired: true } : {}) }, { status: response.status, headers: privateHeaders });
}
