import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { listAuditLogsForAdmin } from '@/services/audit.service';

type AuditLogsPageProps = {
  searchParams?: {
    page?: string;
    action?: string;
    entity?: string;
  };
};

function parsePage(value?: string) {
  const page = Number(value ?? '1');

  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
}

function buildAuditLogsHref({
  page,
  action,
  entity,
}: {
  page: number;
  action?: string;
  entity?: string;
}) {
  const params = new URLSearchParams();

  if (page > 1) {
    params.set('page', String(page));
  }

  if (action) {
    params.set('action', action);
  }

  if (entity) {
    params.set('entity', entity);
  }

  const query = params.toString();

  return query ? `/admin/audit-logs?${query}` : '/admin/audit-logs';
}

function formatMetadata(metadata: unknown) {
  if (!metadata) {
    return '-';
  }

  return JSON.stringify(metadata);
}

export default async function AuditLogsPage({ searchParams }: AuditLogsPageProps) {
  await requireAdmin('/admin/audit-logs');

  const action = searchParams?.action || undefined;
  const entity = searchParams?.entity || undefined;
  const logs = await listAuditLogsForAdmin({
    page: parsePage(searchParams?.page),
    action,
    entity,
  });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-7xl">
        <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-brand-600">Auditoria</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              Logs administrativos
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Historico append-only de acoes criticas executadas no painel.
            </p>
          </div>

          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
            href="/admin"
          >
            Voltar ao dashboard
          </Link>
        </header>

        <form
          className="mt-6 grid gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto]"
          method="get"
        >
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Action</span>
            <select
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              defaultValue={action ?? ''}
              name="action"
            >
              <option value="">Todas</option>
              {logs.actions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Entity</span>
            <select
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              defaultValue={entity ?? ''}
              name="entity"
            >
              <option value="">Todas</option>
              {logs.entities.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-3">
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
              type="submit"
            >
              Filtrar
            </button>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
              href="/admin/audit-logs"
            >
              Limpar
            </Link>
          </div>
        </form>

        <section className="mt-6 rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-950">Eventos</h2>
              <p className="mt-1 text-sm text-slate-500">
                {logs.total.toLocaleString('pt-BR')} registro{logs.total === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Data</th>
                  <th className="px-5 py-3 font-semibold">Usuario</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                  <th className="px-5 py-3 font-semibold">Entity</th>
                  <th className="px-5 py-3 font-semibold">Entity ID</th>
                  <th className="px-5 py-3 font-semibold">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.items.length > 0 ? (
                  logs.items.map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-4 text-slate-700">{formatDate(log.createdAt)}</td>
                      <td className="px-5 py-4 text-slate-700">
                        {log.user ? `${log.user.name} (${log.user.email})` : 'Sistema'}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-950">{log.action}</td>
                      <td className="px-5 py-4 text-slate-700">{log.entity}</td>
                      <td className="px-5 py-4 text-slate-700">{log.entityId ?? '-'}</td>
                      <td className="max-w-[420px] truncate px-5 py-4 font-mono text-xs text-slate-600">
                        {formatMetadata(log.metadata)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-5 py-10 text-center text-slate-500" colSpan={6}>
                      Nenhum log encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {logs.totalPages > 1 ? (
            <nav className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">
              <Link
                aria-disabled={logs.page <= 1}
                className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                  logs.page <= 1
                    ? 'pointer-events-none border-slate-200 text-slate-300'
                    : 'border-slate-300 text-slate-700 hover:border-brand-500 hover:text-brand-600'
                }`}
                href={buildAuditLogsHref({
                  page: Math.max(1, logs.page - 1),
                  action,
                  entity,
                })}
              >
                Anterior
              </Link>

              <span className="text-sm text-slate-600">
                Pagina {logs.page} de {logs.totalPages}
              </span>

              <Link
                aria-disabled={logs.page >= logs.totalPages}
                className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                  logs.page >= logs.totalPages
                    ? 'pointer-events-none border-slate-200 text-slate-300'
                    : 'border-slate-300 text-slate-700 hover:border-brand-500 hover:text-brand-600'
                }`}
                href={buildAuditLogsHref({
                  page: Math.min(logs.totalPages, logs.page + 1),
                  action,
                  entity,
                })}
              >
                Proxima
              </Link>
            </nav>
          ) : null}
        </section>
      </section>
    </main>
  );
}
