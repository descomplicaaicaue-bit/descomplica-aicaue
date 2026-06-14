import { NextResponse } from 'next/server';
import { AuthenticationError, AuthorizationError } from '@/lib/auth';
import { captureException } from '@/lib/monitoring';

export function isAuthError(error: unknown) {
  return error instanceof AuthenticationError || error instanceof AuthorizationError;
}

export function authErrorResponse(error: unknown) {
  if (error instanceof AuthenticationError) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  captureException(error, { source: 'api' });
  return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
}

export function unexpectedApiErrorResponse(error: unknown) {
  captureException(error, { source: 'api' });

  return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
}
