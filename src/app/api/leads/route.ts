import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { authErrorResponse } from '@/lib/api-auth';
import { parseLeadPayload } from '@/lib/lead-validation';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { listAdminLeads } from '@/services/analytics.service';
import { captureLead } from '@/services/leads.service';

const MAX_BODY_SIZE_BYTES = 10_000;

function parsePage(value: string | null) {
  const page = Number(value ?? '1');

  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

export async function GET(request: NextRequest) {
  try {
    const leads = await listAdminLeads(parsePage(request.nextUrl.searchParams.get('page')));

    return NextResponse.json({ leads });
  } catch (error) {
    return authErrorResponse(error);
  }
}

async function parseJsonBody(request: NextRequest) {
  const contentLength = Number(request.headers.get('content-length') ?? 0);

  if (contentLength > MAX_BODY_SIZE_BYTES) {
    return null;
  }

  try {
    const body = (await request.json()) as unknown;

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const ipLimit = checkRateLimit({
    key: `lead:ip:${ip}`,
    limit: 8,
    windowMs: 10 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: 'Muitas tentativas. Tente novamente em instantes.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(ipLimit.retryAfter),
        },
      },
    );
  }

  const payload = await parseJsonBody(request);

  if (!payload) {
    return NextResponse.json({ error: 'Payload invalido' }, { status: 400 });
  }

  const parsed = parseLeadPayload(payload, request.nextUrl.searchParams, request.headers);

  if (!parsed.data) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const emailLimit = checkRateLimit({
    key: `lead:email:${parsed.data.email}`,
    limit: 3,
    windowMs: 60 * 60 * 1000,
  });

  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: 'Muitas tentativas. Tente novamente em instantes.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(emailLimit.retryAfter),
        },
      },
    );
  }

  await captureLead(parsed.data);

  return NextResponse.json(
    { ok: true },
    {
      status: 201,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
