import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isValidSession, SESSION_COOKIE } from '@/lib/auth';
import { DEMO_ONLY } from '@/lib/demo-only';

export async function proxy(request: NextRequest) {
  if (DEMO_ONLY) return NextResponse.redirect(new URL('/dashboard', request.url));

  const pin = process.env.OWNER_PIN;
  if (!pin || await isValidSession(request.cookies.get(SESSION_COOKIE)?.value, pin)) return NextResponse.next();
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/connect/:path*'],
};
