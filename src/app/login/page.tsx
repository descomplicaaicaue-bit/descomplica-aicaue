import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getCurrentUser } from '@/lib/auth';
import { loginAction } from './actions';

type LoginPageProps = {
  searchParams?: {
    error?: string;
    next?: string;
  };
};

function getSafeNextPath(next?: string) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return '';
  }

  return next;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(currentUser.role === 'admin' ? '/admin' : '/');
  }

  const nextPath = getSafeNextPath(searchParams?.next);
  const hasInvalidCredentials = searchParams?.error === 'invalid';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-md rounded-md border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase text-brand-600">descomplica.aicaue</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-950">Entrar na plataforma</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Acesse sua conta para continuar.
          </p>
        </div>

        {hasInvalidCredentials ? (
          <p className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Email ou senha inválidos.
          </p>
        ) : null}

        <form action={loginAction} className="space-y-5">
          <input name="next" type="hidden" value={nextPath} />

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input
              autoComplete="email"
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              name="email"
              required
              type="email"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Senha</span>
            <input
              autoComplete="current-password"
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              name="password"
              required
              type="password"
            />
          </label>

          <Button className="w-full" type="submit">
            Entrar
          </Button>
        </form>
      </section>
    </main>
  );
}
