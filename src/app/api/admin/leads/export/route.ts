import { NextResponse } from 'next/server';
import { authErrorResponse } from '@/lib/api-auth';
import { listAllLeadsForCsv } from '@/services/analytics.service';

function csvEscape(value: unknown) {
  if (value === null || value === undefined) {
    return '';
  }

  const rawText = value instanceof Date ? value.toISOString() : String(value);
  const text = /^[=+\-@]/.test(rawText) ? `'${rawText}` : rawText;

  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  try {
    const leads = await listAllLeadsForCsv();
    const headers = [
      'id',
      'name',
      'email',
      'phone',
      'origin',
      'referrer',
      'userAgent',
      'utmSource',
      'utmMedium',
      'utmCampaign',
      'utmContent',
      'utmTerm',
      'createdAt',
      'updatedAt',
    ];
    const rows = leads.map((lead) =>
      [
        lead.id,
        lead.name,
        lead.email,
        lead.phone,
        lead.origin,
        lead.referrer,
        lead.userAgent,
        lead.utmSource,
        lead.utmMedium,
        lead.utmCampaign,
        lead.utmContent,
        lead.utmTerm,
        lead.createdAt,
        lead.updatedAt,
      ]
        .map(csvEscape)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');

    return new NextResponse(csv, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': 'attachment; filename="leads-descomplica.csv"',
        'Content-Type': 'text/csv; charset=utf-8',
      },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}
