import Link from 'next/link';
import type { Metadata } from 'next';
import { MaterialCard } from '@/components/material-card';
import { absoluteUrl, siteConfig } from '@/lib/site';
import { buildLibraryQueryString, parseMaterialFilters } from '@/lib/materials-query';
import { listCategories } from '@/services/categories.service';
import {
  listAvailableTags,
  listFeaturedMaterials,
  listLibraryMaterials,
} from '@/services/materials.service';

type LibraryPageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: 'Biblioteca gratuita de recursos',
  description:
    'Explore cursos, e-books, ferramentas, templates, guias, checklists e recursos gratuitos selecionados.',
  alternates: {
    canonical: '/biblioteca',
  },
  openGraph: {
    title: 'Biblioteca gratuita de recursos',
    description:
      'Explore cursos, e-books, ferramentas, templates, guias, checklists e recursos gratuitos selecionados.',
    url: absoluteUrl('/biblioteca'),
    siteName: siteConfig.name,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Biblioteca gratuita de recursos',
    description:
      'Explore cursos, e-books, ferramentas, templates, guias, checklists e recursos gratuitos selecionados.',
  },
};

function getPageHref(page: number, searchParams: Record<string, string | string[] | undefined>) {
  const filters = parseMaterialFilters(searchParams);
  const query = buildLibraryQueryString(filters, { page });

  return query ? `/biblioteca?${query}` : '/biblioteca';
}

export default async function LibraryPage({ searchParams = {} }: LibraryPageProps) {
  const filters = parseMaterialFilters(searchParams);
  const [categories, availableTags, featuredMaterials, materials] = await Promise.all([
    listCategories(),
    listAvailableTags(),
    listFeaturedMaterials(),
    listLibraryMaterials(filters),
  ]);

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <section className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-brand-600">Biblioteca</p>
            <h1 className="mt-2 text-4xl font-bold tracking-normal text-slate-950">
              Recursos gratuitos
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
              Encontre materiais por categoria, tags, destaque ou popularidade.
            </p>
          </div>

          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
            href="/"
          >
            Voltar ao inicio
          </Link>
        </div>

        <form
          className="mt-8 grid gap-4 rounded-md border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-[1.5fr_1fr_1fr_auto]"
          method="get"
        >
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Buscar</span>
            <input
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              defaultValue={filters.query ?? ''}
              maxLength={120}
              name="q"
              placeholder="Titulo, descricao, tag ou categoria"
              type="search"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Categoria</span>
            <select
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              defaultValue={filters.categorySlug ?? ''}
              name="category_slug"
            >
              <option value="">Todas</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Ordenar</span>
            <select
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              defaultValue={filters.sort}
              name="sort"
            >
              <option value="recent">Mais recentes</option>
              <option value="views">Mais visualizados</option>
              <option value="featured">Destaques</option>
            </select>
          </label>

          <div className="flex items-end gap-3">
            <label className="flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm text-slate-700">
              <input
                className="h-4 w-4 accent-brand-600"
                defaultChecked={filters.featured}
                name="destaque"
                type="checkbox"
                value="true"
              />
              Destaque
            </label>
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
              type="submit"
            >
              Filtrar
            </button>
          </div>
        </form>

        {availableTags.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {availableTags.map((tag) => {
              const nextTags = filters.tags.includes(tag.tag)
                ? filters.tags.filter((item) => item !== tag.tag)
                : [...filters.tags, tag.tag];
              const query = buildLibraryQueryString(filters, { page: 1, tags: nextTags });

              return (
                <Link
                  className={`rounded-md border px-3 py-1.5 text-sm ${
                    filters.tags.includes(tag.tag)
                      ? 'border-brand-500 bg-brand-50 text-brand-600'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-brand-500 hover:text-brand-600'
                  }`}
                  href={query ? `/biblioteca?${query}` : '/biblioteca'}
                  key={tag.tag}
                >
                  {tag.tag} ({tag.total})
                </Link>
              );
            })}
          </div>
        ) : null}

        {featuredMaterials.length > 0 && !filters.featured ? (
          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-slate-950">Destaques</h2>
              <Link
                className="text-sm font-semibold text-brand-600 hover:text-brand-500"
                href="/biblioteca?destaque=true&sort=featured"
              >
                Ver todos
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {featuredMaterials.map((material) => (
                <MaterialCard key={material.id} material={{ ...material, isFeatured: true }} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-10">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-2xl font-bold text-slate-950">Todos os materiais</h2>
            <p className="text-sm text-slate-500">
              {materials.total} resultado{materials.total === 1 ? '' : 's'}
            </p>
          </div>

          {materials.items.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {materials.items.map((material) => (
                <MaterialCard key={material.id} material={material} />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-slate-200 bg-white px-6 py-12 text-center text-slate-500">
              Nenhum material encontrado com os filtros atuais.
            </div>
          )}
        </section>

        {materials.totalPages > 1 ? (
          <nav className="mt-8 flex items-center justify-center gap-3">
            <Link
              aria-disabled={materials.page <= 1}
              className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                materials.page <= 1
                  ? 'pointer-events-none border-slate-200 text-slate-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-600'
              }`}
              href={getPageHref(Math.max(1, materials.page - 1), searchParams)}
            >
              Anterior
            </Link>

            <span className="text-sm text-slate-600">
              Pagina {materials.page} de {materials.totalPages}
            </span>

            <Link
              aria-disabled={materials.page >= materials.totalPages}
              className={`rounded-md border px-4 py-2 text-sm font-semibold ${
                materials.page >= materials.totalPages
                  ? 'pointer-events-none border-slate-200 text-slate-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-600'
              }`}
              href={getPageHref(Math.min(materials.totalPages, materials.page + 1), searchParams)}
            >
              Proxima
            </Link>
          </nav>
        ) : null}
      </section>
    </main>
  );
}
