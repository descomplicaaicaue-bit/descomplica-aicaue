import { Prisma } from '@prisma/client';
import type { SessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { AuditAction } from '@/services/audit.service';

type AuditedAdminActionInput<Result> = {
  user: SessionUser;
  action: AuditAction;
  entity: string;
  run: (tx: Prisma.TransactionClient) => Promise<Result>;
  getEntityId?: (result: Result) => string | null | undefined;
  getMetadata?: (result: Result) => unknown;
};

export async function auditedAdminAction<Result>({
  user,
  action,
  entity,
  run,
  getEntityId,
  getMetadata,
}: AuditedAdminActionInput<Result>) {
  if (user.role !== 'admin') {
    throw new Error('Admin audit action requires an admin user');
  }

  return prisma.$transaction(async (tx) => {
    const result = await run(tx);
    const metadata = getMetadata?.(result);

    await tx.auditLog.create({
      data: {
        userId: user.id,
        action,
        entity,
        entityId: getEntityId?.(result) ?? null,
        metadata: metadata === undefined ? Prisma.JsonNull : (metadata as Prisma.InputJsonValue),
      },
    });

    return result;
  });
}
