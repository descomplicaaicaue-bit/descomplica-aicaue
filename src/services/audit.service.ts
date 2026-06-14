import { Prisma } from '@prisma/client';
import { assertAdmin, type SessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const AUDIT_LOGS_PAGE_SIZE = 20;

export const AUDIT_ACTIONS = {
  ADMIN_LOGIN: 'admin.login',
  ADMIN_LOGOUT: 'admin.logout',
  MATERIAL_CREATED: 'material.created',
  MATERIAL_UPDATED: 'material.updated',
  MATERIAL_DELETED: 'material.deleted',
  CATEGORY_CREATED: 'category.created',
  LEADS_EXPORTED: 'leads.exported',
  FILE_UPLOADED: 'file.uploaded',
  SYSTEM_CRITICAL_CHANGE: 'system.critical_change',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

type AuditInput = {
  userId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  metadata?: unknown;
};

type AuditFilters = {
  page: number;
  action?: string;
  entity?: string;
};

function normalizePage(page: number) {
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

export async function recordAuditLog(input: AuditInput) {
  return prisma.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      metadata: input.metadata === undefined ? Prisma.JsonNull : (input.metadata as Prisma.InputJsonValue),
    },
  });
}

export async function recordAdminAuditLog(
  user: SessionUser,
  input: Omit<AuditInput, 'userId'>,
) {
  if (user.role !== 'admin') {
    return null;
  }

  return recordAuditLog({
    ...input,
    userId: user.id,
  });
}

export async function listAuditLogsForAdmin(filters: AuditFilters) {
  await assertAdmin();

  const page = normalizePage(filters.page);
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.action) {
    where.action = filters.action;
  }

  if (filters.entity) {
    where.entity = filters.entity;
  }

  const [items, total, actions, entities] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * AUDIT_LOGS_PAGE_SIZE,
      take: AUDIT_LOGS_PAGE_SIZE,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      distinct: ['action'],
      orderBy: { action: 'asc' },
      select: { action: true },
    }),
    prisma.auditLog.findMany({
      distinct: ['entity'],
      orderBy: { entity: 'asc' },
      select: { entity: true },
    }),
  ]);

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / AUDIT_LOGS_PAGE_SIZE)),
    actions: actions.map((item) => item.action),
    entities: entities.map((item) => item.entity),
  };
}
