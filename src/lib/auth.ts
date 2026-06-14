import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { UserRole } from '@prisma/client';
import {
  ACCESS_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createAccessCookieValue,
  type AccessRole,
} from '@/lib/access-cookie';
import { verifyPassword } from '@/lib/password';
import { prisma } from '@/lib/prisma';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: AccessRole;
};

export class AuthenticationError extends Error {
  constructor() {
    super('Authentication required');
  }
}

export class AuthorizationError extends Error {
  constructor() {
    super('Admin access required');
  }
}

function toAccessRole(role: UserRole): AccessRole {
  return role === 'ADMIN' ? 'admin' : 'user';
}

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function getCookieOptions(expires: Date) {
  return {
    expires,
    httpOnly: true,
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };
}

function getLoginRedirect(nextPath?: string) {
  const search = nextPath ? `?next=${encodeURIComponent(nextPath)}` : '';

  return `/login${search}`;
}

function sanitizeRedirectPath(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return null;
  }

  return value;
}

export async function signInWithPassword(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      passwordHash: true,
    },
  });

  const isValidPassword = await verifyPassword(password, user?.passwordHash ?? null);

  if (!user || !isValidPassword) {
    return null;
  }

  return createAuthSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: toAccessRole(user.role),
  });
}

export async function createAuthSession(user: SessionUser) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
    select: { id: true },
  });

  const accessCookie = await createAccessCookieValue({
    sub: user.id,
    sid: session.id,
    role: user.role,
    exp: Math.floor(expiresAt.getTime() / 1000),
  });

  cookies().set(SESSION_COOKIE_NAME, token, getCookieOptions(expiresAt));
  cookies().set(ACCESS_COOKIE_NAME, accessCookie, getCookieOptions(expiresAt));

  return user;
}

export async function destroyCurrentSession() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.session.deleteMany({
      where: { tokenHash: hashSessionToken(token) },
    });
  }

  cookies().delete(SESSION_COOKIE_NAME);
  cookies().delete(ACCESS_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: toAccessRole(session.user.role),
  };
}

export async function requireUser(nextPath?: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(getLoginRedirect(nextPath));
  }

  return user;
}

export async function requireAdmin(nextPath?: string) {
  const user = await requireUser(nextPath);

  if (user.role !== 'admin') {
    redirect('/');
  }

  return user;
}

export async function assertAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthenticationError();
  }

  if (user.role !== 'admin') {
    throw new AuthorizationError();
  }

  return user;
}

export function getRedirectPathFromForm(formData: FormData) {
  return sanitizeRedirectPath(formData.get('next'));
}
