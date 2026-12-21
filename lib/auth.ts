// Optional PIN for the upload page. The cookie holds an expiry time signed with the PIN,
// so it can't be forged, runs out by itself, and stops working when the PIN changes.

export const SESSION_COOKIE = 'knack_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

async function sign(message: string, pin: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}

/** Takes the same time wherever the texts differ, so timing gives nothing away. */
function sameText(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return difference === 0;
}

export async function createSession(pin: string, now = Date.now()): Promise<string> {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${await sign(expires, pin)}`;
}

export async function isValidSession(cookie: string | undefined, pin: string, now = Date.now()): Promise<boolean> {
  const [expires, signature] = (cookie ?? '').split('.');
  if (!expires || !signature || !(Number(expires) > now)) return false;
  return sameText(signature, await sign(expires, pin));
}

export async function isCorrectPin(given: unknown, pin: string): Promise<boolean> {
  // Signing first makes both sides the same length.
  return typeof given === 'string' && sameText(await sign('pin', given || ' '), await sign('pin', pin));
}

// shortcut: counts wrong PINs for everyone together and forgets them on restart, which suits
// one owner on one server; use a shared store if several servers run at once.
const MAX_WRONG = 5;
const LOCK_MS = 15 * 60 * 1000;
let wrong: number[] = [];

export const isLocked = (now = Date.now()) => (wrong = wrong.filter((t) => now - t < LOCK_MS)).length >= MAX_WRONG;
export const recordWrongPin = (now = Date.now()) => { wrong.push(now); };
export const clearWrongPins = () => { wrong = []; };
