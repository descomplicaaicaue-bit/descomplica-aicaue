import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { requireAdmin } from '@/lib/auth';
import {
  getAdminDashboardMetrics,
  listAdminLeads,
} from '@/services/analytics.service';

type AdminPageProps = {
  searchParams?: {
    page?: string;
  };
};

type AttributionListProps = {
  title: string;
  items: Array<{
    value: string;
    total: number;
  }>;
};

function parsePage(value?: string) {
  const page = Number(value ?? '1');

  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <article className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-slate-950">{value.toLocaleString('pt-BR')}</p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </article>
  );
}

function AttributionList({ title, items }: AttributionListProps) {
  const max = Math.max(...items.map((item) => item.total), 1);

  return (
    <article className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-950">{title}</h2>
      <div className="mt-5 space-y-4">
        {items.length > 0 ? (
          items.map((item) => (
            <div key={item.value}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{item.value}</span>
                <span className="font-semibold text-slate-950">{item.total}</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-100">
                <div
                  className="h-2 rounded-full bg-brand-600"
                  style={{ width: `${Math.max(8, (item.total / max) * 100)}%` }}
                />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500">Sem dados suficientes.</p>
        )}
      </div>
    </article>
  );
}

function getPageHref(page: number) {
  return `/admin?page=${page}`;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const user = await requireAdmin('/admin');
  const page = parsePage(searchParams?.page);
  const [metrics, leads] = await Promise.all([
    getAdminDashboardMetrics(),
    listAdminLeads(page),
  ]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-7xl">
        <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-brand-600">Admin dashboard</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              Visao geral
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Leads, canais de origem e performance da biblioteca. Logado como {user.name}.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
              href="/admin/audit-logs"
            >
              Ver auditoria
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
              href="/admin/materials/upload"
            >
              Upload material
            </Link>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
              href="/api/admin/leads/export"
            >
              Exportar leads CSV
            </Link>
            <form action="/logout" method="post">
              <Button className="w-full sm:w-auto" type="submit">
                Sair
              </Button>
            </form>
          </div>
        </header>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total de leads" value={metrics.leads.total} />
          <MetricCard label="Leads hoje" value={metrics.leads.today} />
          <MetricCard label="Ultimos 7 dias" value={metrics.leads.last7Days} />
          <MetricCard label="Ultimos 30 dias" value={metrics.leads.last30Days} />
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <AttributionList items={metrics.attribution.sources} title="Top utm_source" />
          <AttributionList items={metrics.attribution.mediums} title="Top utm_medium" />
          <AttributionList items={metrics.attribution.campaigns} title="Top utm_campaign" />
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <MetricCard label="Total de materiais" value={metrics.materials.total} />
            <MetricCard label="Materiais em destaque" value={metrics.materials.featured} />
          </div>

          <article className="rounded-md border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-950">Materiais mais visualizados</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {metrics.materials.mostViewed.length > 0 ? (
                metrics.materials.mostViewed.map((material) => (
                  <div
                    className="flex items-center justify-between gap-4 px-5 py-4"
                    key={material.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-950">
                        {material.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {material.isFeatured ? 'Destaque' : 'Padrao'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-slate-950">
                        {material.viewCount.toLocaleString('pt-BR')}
                      </p>
                      <p className="text-xs text-slate-500">views</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="px-5 py-8 text-sm text-slate-500">
                  Nenhum material com visualizacoes ainda.
                </p>
              )}
            </div>
          </article>
        </section>

        <section className="mt-6 rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-950">Leads capturados</h2>
              <p className="mt-1 text-sm text-slate-500">
                {leads.total.toLocaleString('pt-BR')} lead{leads.total === 1 ? '' : 's'} no total
              </p>
            </div>
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
              href="/api/admin/leads/export"
            >
              Exportar CSV
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nome</th>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold">Telefone</th>
                  <th className="px-5 py-3 font-semibold">Origem</th>
                  <th className="px-5 py-3 font-semibold">UTM source</th>
                  <th className="px-5 py-3 font-semibold">UTM medium</th>
                  <th className="px-5 py-3 font-semibold">UTM campaign</th>
                  <th className="px-5 py-3 font-semibold">Criado em</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.items.length > 0 ? (
                  leads.items.map((lead) => (
                    <tr key={lead.id}>
                      <td className="px-5 py-4 font-medium text-slate-950">{lead.name}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.email}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.phone ?? '-'}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.origin ?? '-'}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.utmSource ?? '-'}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.utmMedium ?? '-'}</td>
                      <td className="px-5 py-4 text-slate-700">{lead.utmCampaign ?? '-'}</td>
                      <td className="px-5 py-4 text-slate-700">{formatDate(lead.createdAt)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-5 py-10 text-center text-slate-500" colSpan={8}>
                      Nenhum lead cadastrado ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {leads.totalPages > 1 ? (
            <nav className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">
              <Link
                aria-disabled={leads.page <= 1}
                className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                  leads.page <= 1
                    ? 'pointer-events-none border-slate-200 text-slate-300'
                    : 'border-slate-300 text-slate-700 hover:border-brand-500 hover:text-brand-600'
                }`}
                href={getPageHref(Math.max(1, leads.page - 1))}
              >
                Anterior
              </Link>

              <span className="text-sm text-slate-600">
                Pagina {leads.page} de {leads.totalPages}
              </span>

              <Link
                aria-disabled={leads.page >= leads.totalPages}
                className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                  leads.page >= leads.totalPages
                    ? 'pointer-events-none border-slate-200 text-slate-300'
                    : 'border-slate-300 text-slate-700 hover:border-brand-500 hover:text-brand-600'
                }`}
                href={getPageHref(Math.min(leads.totalPages, leads.page + 1))}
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
