'use server';

import { redirect } from 'next/navigation';
import { destroyCurrentSession, getCurrentUser } from '@/lib/auth';
import { AUDIT_ACTIONS, recordAdminAuditLog } from '@/services/audit.service';

export async function logoutAction() {
  const user = await getCurrentUser();

  if (user?.role === 'admin') {
    await recordAdminAuditLog(user, {
      action: AUDIT_ACTIONS.ADMIN_LOGOUT,
      entity: 'session',
      metadata: {
        email: user.email,
      },
    });
  }

  await destroyCurrentSession();
  redirect('/login');
}
