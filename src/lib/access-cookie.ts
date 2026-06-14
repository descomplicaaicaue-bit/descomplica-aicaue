export const ACCESS_COOKIE_NAME = 'dac_access';
export const SESSION_COOKIE_NAME = 'dac_session';

export type AccessRole = 'admin' | 'user';

export type AccessCookiePayload = {
  sub: string;
  sid: string;
  role: AccessRole;
  exp: number;
};

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

  if (secret) {
    if (process.env.NODE_ENV === 'production' && secret.length < 32) {
      throw new Error('AUTH_SECRET precisa ter pelo menos 32 caracteres em produção.');
    }

    return secret;
  }

  if (process.env.NODE_ENV !== 'production') {
    return 'development-only-auth-secret-change-before-production';
  }

  throw new Error('AUTH_SECRET precisa estar configurado em produção.');
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function base64UrlToBytes(value: string) {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getAuthSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));

  return bytesToBase64Url(new Uint8Array(signature));
}

function encodePayload(payload: AccessCookiePayload) {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

function decodePayload(value: string): AccessCookiePayload | null {
  try {
    const decoded = new TextDecoder().decode(base64UrlToBytes(value));
    const payload = JSON.parse(decoded) as Partial<AccessCookiePayload>;

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      (payload.role !== 'admin' && payload.role !== 'user') ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    return payload as AccessCookiePayload;
  } catch {
    return null;
  }
}

export async function createAccessCookieValue(payload: AccessCookiePayload) {
  const encodedPayload = encodePayload(payload);
  const signature = await sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export async function verifyAccessCookieValue(value: string | undefined) {
  if (!value) {
    return null;
  }

  const [encodedPayload, signature] = value.split('.');

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = await sign(encodedPayload);

  if (signature !== expectedSignature) {
    return null;
  }

  const payload = decodePayload(encodedPayload);

  if (!payload || payload.exp <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  return payload;
}
