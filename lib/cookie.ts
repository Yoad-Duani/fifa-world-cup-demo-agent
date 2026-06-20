export const COOKIE_NAME = 'auth-token';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

async function getKey(): Promise<CryptoKey> {
  const secret = process.env.COOKIE_SECRET ?? 'dev-secret-please-change-in-production';
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createAuthToken(): Promise<string> {
  const ts = Date.now().toString();
  const key = await getKey();
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ts));
  return `${ts}.${toHex(sig)}`;
}

export async function verifyAuthToken(token: string): Promise<boolean> {
  try {
    const dot = token.indexOf('.');
    if (dot === -1) return false;
    const ts = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (Date.now() - parseInt(ts) > MAX_AGE_MS) return false;
    const key = await getKey();
    const expected = toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ts)));
    return sig === expected;
  } catch {
    return false;
  }
}
