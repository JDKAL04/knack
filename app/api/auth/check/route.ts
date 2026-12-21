import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isValidSession, SESSION_COOKIE } from '@/lib/auth';

export async function GET() {
  const pin = process.env.OWNER_PIN;
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  return NextResponse.json({
    authRequired: Boolean(pin),
    authenticated: !pin || await isValidSession(session, pin),
  });
}
