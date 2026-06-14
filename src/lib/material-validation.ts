export type MaterialAdminInput = {
  title: string;
  description?: string;
  categoryId?: string;
  tags?: string[];
  isFeatured?: boolean;
  coverUploadIntentId?: string;
  fileUploadIntentId?: string;
};

function normalizeString(value: unknown, maxLength: number) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.replace(/\s+/g, ' ').trim().slice(0, maxLength);

  return normalized || undefined;
}

function normalizeTags(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map((tag) => normalizeString(tag, 40)?.toLowerCase())
        .filter((tag): tag is string => Boolean(tag)),
    ),
  ).slice(0, 12);
}

export async function parseJsonPayload(request: Request) {
  try {
    const payload = (await request.json()) as unknown;

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return null;
    }

    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function parseMaterialAdminInput(payload: Record<string, unknown>) {
  const title = normalizeString(payload.title, 120);

  if (!title) {
    return { data: null, error: 'Titulo obrigatorio' };
  }

  const data: MaterialAdminInput = {
    title,
    description: normalizeString(payload.description, 2000),
    categoryId: normalizeString(payload.categoryId, 120),
    tags: normalizeTags(payload.tags),
    isFeatured: payload.isFeatured === true,
    coverUploadIntentId: normalizeString(payload.coverUploadIntentId, 120),
    fileUploadIntentId: normalizeString(payload.fileUploadIntentId, 120),
  };

  return { data, error: null };
}
