import { assertAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS, recordAdminAuditLog } from '@/services/audit.service';

export const ADMIN_LEADS_PAGE_SIZE = 15;

export type LeadAttributionField = 'utmSource' | 'utmMedium' | 'utmCampaign';

type TopAttributionRow = {
  value: string | null;
  total: bigint;
};

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);

  return date;
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);

  return date;
}

function normalizePage(page: number) {
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

async function getTopAttribution(field: LeadAttributionField) {
  const columnByField = {
    utmSource: 'utmSource',
    utmMedium: 'utmMedium',
    utmCampaign: 'utmCampaign',
  } satisfies Record<LeadAttributionField, string>;
  const column = columnByField[field];
  const rows = await prisma.$queryRawUnsafe<TopAttributionRow[]>(
    `
      SELECT COALESCE(NULLIF(TRIM("${column}"), ''), 'direct') AS value, COUNT(*)::bigint AS total
      FROM "leads"
      GROUP BY COALESCE(NULLIF(TRIM("${column}"), ''), 'direct')
      ORDER BY total DESC, value ASC
      LIMIT 5
    `,
  );

  return rows.map((row) => ({
    value: row.value ?? 'direct',
    total: Number(row.total),
  }));
}

export async function getAdminDashboardMetrics() {
  await assertAdmin();

  const today = startOfToday();
  const last7Days = daysAgo(7);
  const last30Days = daysAgo(30);

  const [
    totalLeads,
    leadsToday,
    leadsLast7Days,
    leadsLast30Days,
    topSources,
    topMediums,
    topCampaigns,
    totalMaterials,
    featuredMaterials,
    mostViewedMaterials,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { createdAt: { gte: today } } }),
    prisma.lead.count({ where: { createdAt: { gte: last7Days } } }),
    prisma.lead.count({ where: { createdAt: { gte: last30Days } } }),
    getTopAttribution('utmSource'),
    getTopAttribution('utmMedium'),
    getTopAttribution('utmCampaign'),
    prisma.material.count(),
    prisma.material.count({ where: { isFeatured: true } }),
    prisma.material.findMany({
      orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        viewCount: true,
        isFeatured: true,
      },
    }),
  ]);

  return {
    leads: {
      total: totalLeads,
      today: leadsToday,
      last7Days: leadsLast7Days,
      last30Days: leadsLast30Days,
    },
    attribution: {
      sources: topSources,
      mediums: topMediums,
      campaigns: topCampaigns,
    },
    materials: {
      total: totalMaterials,
      featured: featuredMaterials,
      mostViewed: mostViewedMaterials,
    },
  };
}

export async function listAdminLeads(page: number) {
  await assertAdmin();

  const currentPage = normalizePage(page);
  const skip = (currentPage - 1) * ADMIN_LEADS_PAGE_SIZE;

  const [items, total] = await Promise.all([
    prisma.lead.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: ADMIN_LEADS_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        origin: true,
        utmSource: true,
        utmMedium: true,
        utmCampaign: true,
        createdAt: true,
      },
    }),
    prisma.lead.count(),
  ]);

  return {
    items,
    total,
    page: currentPage,
    totalPages: Math.max(1, Math.ceil(total / ADMIN_LEADS_PAGE_SIZE)),
  };
}

export async function listAllLeadsForCsv() {
  const user = await assertAdmin();

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      origin: true,
      referrer: true,
      userAgent: true,
      utmSource: true,
      utmMedium: true,
      utmCampaign: true,
      utmContent: true,
      utmTerm: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await recordAdminAuditLog(user, {
    action: AUDIT_ACTIONS.LEADS_EXPORTED,
    entity: 'lead',
    metadata: {
      count: leads.length,
    },
  });

  return leads;
}
