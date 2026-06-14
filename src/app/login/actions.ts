'use server';

import { redirect } from 'next/navigation';
import { getRedirectPathFromForm, signInWithPassword } from '@/lib/auth';
import { AUDIT_ACTIONS, recordAdminAuditLog } from '@/services/audit.service';

export async function loginAction(formData: FormData) {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');
  const nextPath = getRedirectPathFromForm(formData);
  const user = await signInWithPassword(email, password);

  if (!user) {
    const search = new URLSearchParams();

    search.set('error', 'invalid');

    if (nextPath) {
      search.set('next', nextPath);
    }

    redirect(`/login?${search.toString()}`);
  }

  if (user.role === 'admin') {
    await recordAdminAuditLog(user, {
      action: AUDIT_ACTIONS.ADMIN_LOGIN,
      entity: 'session',
      metadata: {
        email: user.email,
      },
    });
  }

  redirect(nextPath ?? (user.role === 'admin' ? '/admin' : '/'));
}
