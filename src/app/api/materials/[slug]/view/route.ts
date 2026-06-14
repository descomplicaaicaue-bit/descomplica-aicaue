import { NextResponse, type NextRequest } from 'next/server';
import { getClientIp, checkRateLimit } from '@/lib/rate-limit';
import { incrementMaterialView } from '@/services/materials.service';

const VIEW_COOKIE_NAME = 'dac_material_views';
const VIEW_WINDOW_MS = 60 * 60 * 1000;

type RouteContext = {
  params: {
    slug: string;
  };
};

function readViewedSlugs(value: string | undefined) {
  return new Set(
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(-40),
  );
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const slug = params.slug.trim();

  if (!slug) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const viewedSlugs = readViewedSlugs(request.cookies.get(VIEW_COOKIE_NAME)?.value);

  if (viewedSlugs.has(slug)) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit({
    key: `material-view:${ip}:${slug}`,
    limit: 1,
    windowMs: VIEW_WINDOW_MS,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { ok: true, counted: false },
      {
        headers: {
          'Retry-After': String(limit.retryAfter),
        },
      },
    );
  }

  const result = await incrementMaterialView(slug);

  if (result.count === 0) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  viewedSlugs.add(slug);

  const response = NextResponse.json({ ok: true, counted: true });

  response.cookies.set(VIEW_COOKIE_NAME, Array.from(viewedSlugs).slice(-40).join(','), {
    httpOnly: true,
    maxAge: Math.floor(VIEW_WINDOW_MS / 1000),
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return response;
}
