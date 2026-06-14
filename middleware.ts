import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE_NAME, verifyAccessCookieValue } from '@/lib/access-cookie';

function isApiRoute(pathname: string) {
  return pathname.startsWith('/api/');
}

function loginRedirect(request: NextRequest) {
  const url = request.nextUrl.clone();
  const loginUrl = new URL('/login', request.url);

  loginUrl.searchParams.set('next', `${url.pathname}${url.search}`);

  return NextResponse.redirect(loginUrl);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === '/api/leads' && request.method === 'POST') {
    return NextResponse.next();
  }

  const access = await verifyAccessCookieValue(request.cookies.get(ACCESS_COOKIE_NAME)?.value);

  if (!access) {
    if (isApiRoute(pathname)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    return loginRedirect(request);
  }

  if (access.role !== 'admin') {
    if (isApiRoute(pathname)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/leads/:path*'],
};
