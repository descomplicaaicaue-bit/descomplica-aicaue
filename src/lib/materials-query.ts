export const MATERIAL_PAGE_SIZE = 9;

export type MaterialSort = 'recent' | 'views' | 'featured';

export type MaterialFilters = {
  page: number;
  query?: string;
  categorySlug?: string;
  tags: string[];
  featured?: boolean;
  sort: MaterialSort;
};

function normalizeString(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeTag(value: string) {
  return normalizeString(value).toLowerCase().slice(0, 40);
}

function readSingleParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export function slugify(value: string) {
  return normalizeString(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

export function parseMaterialFilters(
  searchParams: Record<string, string | string[] | undefined>,
): MaterialFilters {
  const page = Number(readSingleParam(searchParams.page) ?? '1');
  const rawSort = readSingleParam(searchParams.sort);
  const rawTags = readSingleParam(searchParams.tags) ?? '';
  const rawFeatured = readSingleParam(searchParams.destaque);

  const sort: MaterialSort =
    rawSort === 'views' || rawSort === 'featured' || rawSort === 'recent' ? rawSort : 'recent';

  return {
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    query: normalizeString(readSingleParam(searchParams.q) ?? '').slice(0, 120) || undefined,
    categorySlug:
      slugify(readSingleParam(searchParams.category_slug) ?? '') ||
      slugify(readSingleParam(searchParams.categoria) ?? '') ||
      undefined,
    tags: rawTags
      .split(',')
      .map(normalizeTag)
      .filter(Boolean)
      .slice(0, 5),
    featured: rawFeatured === 'true' || rawFeatured === '1' ? true : undefined,
    sort,
  };
}

export function buildLibraryQueryString(
  filters: MaterialFilters,
  overrides: Partial<MaterialFilters>,
) {
  const nextFilters = {
    ...filters,
    ...overrides,
  };
  const params = new URLSearchParams();

  if (nextFilters.query) {
    params.set('q', nextFilters.query);
  }

  if (nextFilters.categorySlug) {
    params.set('category_slug', nextFilters.categorySlug);
  }

  if (nextFilters.tags.length > 0) {
    params.set('tags', nextFilters.tags.join(','));
  }

  if (nextFilters.featured) {
    params.set('destaque', 'true');
  }

  if (nextFilters.sort !== 'recent') {
    params.set('sort', nextFilters.sort);
  }

  if (nextFilters.page > 1) {
    params.set('page', String(nextFilters.page));
  }

  return params.toString();
}
