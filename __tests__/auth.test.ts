import { clearWrongPins, createSession, isCorrectPin, isLocked, isValidSession, recordWrongPin, SESSION_SECONDS } from '../lib/auth';

const NOW = 1_800_000_000_000;

test('a session works until it expires, and only with the same PIN', async () => {
  const cookie = await createSession('1234', NOW);
  expect(cookie).not.toContain('1234');
  expect(await isValidSession(cookie, '1234', NOW + 1000)).toBe(true);
  expect(await isValidSession(cookie, '9999', NOW + 1000)).toBe(false);
  expect(await isValidSession(cookie, '1234', NOW + SESSION_SECONDS * 1000 + 1)).toBe(false);
});

test('changed, empty and old-style cookies are refused', async () => {
  const [expires, signature] = (await createSession('1234', NOW)).split('.');
  const old = 'a'.repeat(64);
  for (const cookie of [undefined, '', '.', expires, old, `${Number(expires) + 1}.${signature}`, `${expires}.`, `${expires}.${old}`, `abc.${signature}`]) {
    expect(await isValidSession(cookie, '1234', NOW)).toBe(false);
  }
});

test('only the exact PIN is correct', async () => {
  expect(await isCorrectPin('1234', '1234')).toBe(true);
  for (const pin of ['', '123', '12345', 1234, null, undefined, ['1234']]) expect(await isCorrectPin(pin, '1234')).toBe(false);
});

test('five wrong PINs lock the login for 15 minutes', () => {
  clearWrongPins();
  for (let i = 0; i < 4; i++) recordWrongPin(NOW);
  expect(isLocked(NOW)).toBe(false);
  recordWrongPin(NOW);
  expect(isLocked(NOW)).toBe(true);
  expect(isLocked(NOW + 15 * 60 * 1000)).toBe(false);
});
