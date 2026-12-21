import { NextResponse } from 'next/server';
import {
  clearWrongPins, createSession, isCorrectPin, isLocked, recordWrongPin, SESSION_COOKIE, SESSION_SECONDS,
} from '@/lib/auth';

export async function POST(request: Request) {
  const pin = process.env.OWNER_PIN;
  if (!pin) return NextResponse.json({ ok: true });

  if (isLocked()) {
    return NextResponse.json({ error: 'Too many wrong PINs. Try again in 15 minutes.' }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { pin?: unknown } | null;
  if (!await isCorrectPin(body?.pin, pin)) {
    recordWrongPin();
    return NextResponse.json({ error: 'Wrong PIN' }, { status: 401 });
  }

  clearWrongPins();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSession(pin), {
    httpOnly: true,
    // Browsers ignore secure cookies on plain http, which is how the app runs locally.
    secure: request.headers.get('x-forwarded-proto') === 'https' || new URL(request.url).protocol === 'https:',
    sameSite: 'strict',
    maxAge: SESSION_SECONDS,
    path: '/',
  });
  return response;
}
