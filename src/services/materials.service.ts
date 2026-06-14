import type { Prisma } from '@prisma/client';
import { cache } from 'react';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { assertAdmin } from '@/lib/auth';
import { auditedAdminAction } from '@/lib/audit-middleware';
import {
  MATERIAL_PAGE_SIZE,
  slugify,
  type MaterialFilters,
  type MaterialSort,
} from '@/lib/materials-query';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS } from '@/services/audit.service';

type MaterialWriteInput = {
  title: string;
  description?: string;
  categoryId?: string;
  tags?: string[];
  isFeatured?: boolean;
  coverUploadIntentId?: string;
  fileUploadIntentId?: string;
};

type UploadAssetData = {
  bucket: string;
  objectKey: string;
  originalName: string;
  mimeType: string;
  size: number;
};

function getOrderBy(sort: MaterialSort): Prisma.MaterialOrderByWithRelationInput[] {
  if (sort === 'views') {
    return [{ viewCount: 'desc' }, { createdAt: 'desc' }];
  }

  if (sort === 'featured') {
    return [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
  }

  return [{ createdAt: 'desc' }];
}

function getMaterialWhere(filters: MaterialFilters): Prisma.MaterialWhereInput {
  const where: Prisma.MaterialWhereInput = {
    slug: { not: null },
  };

  if (filters.categorySlug) {
    where.category = {
      slug: filters.categorySlug,
    };
  }

  if (filters.tags.length > 0) {
    where.tags = {
      hasSome: filters.tags,
    };
  }

  if (filters.featured) {
    where.isFeatured = true;
  }

  if (filters.query) {
    const query = filters.query;
    const queryAsTag = query.toLowerCase();

    where.OR = [
      { title: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
      { tags: { has: queryAsTag } },
      { category: { name: { contains: query, mode: 'insensitive' } } },
    ];
  }

  return where;
}

function normalizeTags(tags: string[] = []) {
  return Array.from(
    new Set(tags.map((tag) => tag.replace(/\s+/g, ' ').trim().toLowerCase()).filter(Boolean)),
  ).slice(0, 12);
}

async function buildUniqueMaterialSlug(title: string, currentMaterialId?: string) {
  const baseSlug = slugify(title);

  if (!baseSlug) {
    throw new Error('Material slug is invalid');
  }

  const existingMaterials = await prisma.material.findMany({
    where: {
      slug: {
        startsWith: baseSlug,
      },
      ...(currentMaterialId
        ? {
            NOT: {
              id: currentMaterialId,
            },
          }
        : {}),
    },
    select: {
      slug: true,
    },
  });
  const existingSlugs = new Set(existingMaterials.map((material) => material.slug));

  if (!existingSlugs.has(baseSlug)) {
    return baseSlug;
  }

  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${baseSlug}-${index}`;

    if (!existingSlugs.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('Could not create a unique material slug');
}

async function getCompletedUploadAsset(
  tx: Prisma.TransactionClient,
  userId: string,
  uploadIntentId: string | undefined,
  kind: 'cover' | 'file',
): Promise<UploadAssetData | null> {
  if (!uploadIntentId) {
    return null;
  }

  const uploadIntent = await tx.uploadIntent.findUnique({
    where: { id: uploadIntentId },
    select: {
      userId: true,
      bucket: true,
      objectKey: true,
      kind: true,
      originalName: true,
      mimeType: true,
      size: true,
      status: true,
    },
  });

  if (
    !uploadIntent ||
    uploadIntent.userId !== userId ||
    uploadIntent.kind !== kind ||
    uploadIntent.status !== 'COMPLETED'
  ) {
    throw new Error(`Upload de ${kind} invalido`);
  }

  return {
    bucket: uploadIntent.bucket,
    objectKey: uploadIntent.objectKey,
    originalName: uploadIntent.originalName,
    mimeType: uploadIntent.mimeType,
    size: uploadIntent.size,
  };
}

function buildMaterialAssetData({
  cover,
  file,
}: {
  cover: UploadAssetData | null;
  file: UploadAssetData | null;
}) {
  return {
    ...(cover
      ? {
          coverBucket: cover.bucket,
          coverKey: cover.objectKey,
          coverName: cover.originalName,
          coverMime: cover.mimeType,
          coverSize: cover.size,
        }
      : {}),
    ...(file
      ? {
          fileBucket: file.bucket,
          fileKey: file.objectKey,
          fileName: file.originalName,
          fileMime: file.mimeType,
          fileSize: file.size,
        }
      : {}),
  };
}

export async function listLibraryMaterials(filters: MaterialFilters) {
  const where = getMaterialWhere(filters);
  const skip = (filters.page - 1) * MATERIAL_PAGE_SIZE;

  const [items, total] = await Promise.all([
    prisma.material.findMany({
      where,
      orderBy: getOrderBy(filters.sort),
      skip,
      take: MATERIAL_PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        tags: true,
        isFeatured: true,
        viewCount: true,
        createdAt: true,
        coverKey: true,
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.material.count({ where }),
  ]);

  return {
    items,
    total,
    page: filters.page,
    totalPages: Math.max(1, Math.ceil(total / MATERIAL_PAGE_SIZE)),
  };
}

async function listFeaturedMaterialsFromDatabase() {
  return prisma.material.findMany({
    where: {
      slug: { not: null },
      isFeatured: true,
    },
    orderBy: [{ createdAt: 'desc' }],
    take: 3,
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      tags: true,
      viewCount: true,
      coverKey: true,
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  });
}

export const listFeaturedMaterials = unstable_cache(
  listFeaturedMaterialsFromDatabase,
  ['featured-materials'],
  {
    revalidate: 300,
    tags: ['featured-materials'],
  },
);

async function listAvailableTagsFromDatabase() {
  const rows = await prisma.$queryRaw<Array<{ tag: string; total: bigint }>>`
    SELECT tag, COUNT(*)::bigint AS total
    FROM "materials", unnest("tags") AS tag
    WHERE "slug" IS NOT NULL
    GROUP BY tag
    ORDER BY total DESC, tag ASC
    LIMIT 30
  `;

  return rows.map((row) => ({
    tag: row.tag,
    total: Number(row.total),
  }));
}

export const listAvailableTags = unstable_cache(listAvailableTagsFromDatabase, ['material-tags'], {
  revalidate: 300,
  tags: ['material-tags'],
});

function revalidateMaterialCaches(slug?: string | null) {
  revalidateTag('featured-materials');
  revalidateTag('material-tags');
  revalidatePath('/biblioteca');

  if (slug) {
    revalidatePath(`/biblioteca/${slug}`);
  }
}

export const getPublicMaterialBySlug = cache(async function getPublicMaterialBySlug(slug: string) {
  return prisma.material.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      tags: true,
      isFeatured: true,
      viewCount: true,
      createdAt: true,
      coverBucket: true,
      coverKey: true,
      coverName: true,
      coverMime: true,
      coverSize: true,
      fileBucket: true,
      fileKey: true,
      fileName: true,
      fileMime: true,
      fileSize: true,
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  });
});

export async function getPublicMaterialAssetBySlug(slug: string, kind: 'cover' | 'file') {
  const material = await prisma.material.findUnique({
    where: { slug },
    select: {
      coverBucket: true,
      coverKey: true,
      coverName: true,
      fileBucket: true,
      fileKey: true,
      fileName: true,
    },
  });

  if (!material) {
    return null;
  }

  if (kind === 'cover' && material.coverBucket && material.coverKey) {
    return {
      bucket: material.coverBucket,
      objectKey: material.coverKey,
      fileName: material.coverName,
    };
  }

  if (kind === 'file' && material.fileBucket && material.fileKey) {
    return {
      bucket: material.fileBucket,
      objectKey: material.fileKey,
      fileName: material.fileName,
    };
  }

  return null;
}

export async function incrementMaterialView(slug: string) {
  return prisma.material.updateMany({
    where: { slug },
    data: {
      viewCount: {
        increment: 1,
      },
    },
  });
}

export async function createMaterialForAdmin(input: MaterialWriteInput) {
  const user = await assertAdmin();

  const title = input.title.replace(/\s+/g, ' ').trim();

  if (!title) {
    throw new Error('Material title is required');
  }

  const slug = await buildUniqueMaterialSlug(title);

  const material = await auditedAdminAction({
    user,
    action: AUDIT_ACTIONS.MATERIAL_CREATED,
    entity: 'material',
    run: async (tx) => {
      const cover = await getCompletedUploadAsset(tx, user.id, input.coverUploadIntentId, 'cover');
      const file = await getCompletedUploadAsset(tx, user.id, input.fileUploadIntentId, 'file');

      return tx.material.create({
        data: {
          title,
          slug,
          description: input.description?.trim(),
          categoryId: input.categoryId,
          tags: normalizeTags(input.tags),
          isFeatured: input.isFeatured ?? false,
          ...buildMaterialAssetData({ cover, file }),
        },
      });
    },
    getEntityId: (material) => material.id,
    getMetadata: (material) => ({
      title: material.title,
      slug: material.slug,
      categoryId: material.categoryId,
      isFeatured: material.isFeatured,
      tags: material.tags,
      coverKey: material.coverKey,
      fileKey: material.fileKey,
    }),
  });

  revalidateMaterialCaches(material.slug);

  return material;
}

export async function updateMaterialForAdmin(id: string, input: MaterialWriteInput) {
  const user = await assertAdmin();

  const title = input.title.replace(/\s+/g, ' ').trim();

  if (!title) {
    throw new Error('Material title is required');
  }

  const slug = await buildUniqueMaterialSlug(title, id);

  const result = await auditedAdminAction({
    user,
    action: AUDIT_ACTIONS.MATERIAL_UPDATED,
    entity: 'material',
    run: async (tx) => {
      const cover = await getCompletedUploadAsset(tx, user.id, input.coverUploadIntentId, 'cover');
      const file = await getCompletedUploadAsset(tx, user.id, input.fileUploadIntentId, 'file');
      const previousMaterial = await tx.material.findUnique({
        where: { id },
        select: {
          title: true,
          slug: true,
          categoryId: true,
          tags: true,
          isFeatured: true,
          coverKey: true,
          fileKey: true,
        },
      });
      const material = await tx.material.update({
        where: { id },
        data: {
          title,
          slug,
          description: input.description?.trim(),
          categoryId: input.categoryId,
          tags: normalizeTags(input.tags),
          isFeatured: input.isFeatured ?? false,
          ...buildMaterialAssetData({ cover, file }),
        },
      });

      return { previousMaterial, material };
    },
    getEntityId: (result) => result.material.id,
    getMetadata: (result) => ({
      before: result.previousMaterial,
      after: {
        title: result.material.title,
        slug: result.material.slug,
        categoryId: result.material.categoryId,
        isFeatured: result.material.isFeatured,
        tags: result.material.tags,
        coverKey: result.material.coverKey,
        fileKey: result.material.fileKey,
      },
    }),
  });

  revalidateMaterialCaches(result.material.slug);

  return result.material;
}

export async function deleteMaterialForAdmin(id: string) {
  const user = await assertAdmin();

  const material = await auditedAdminAction({
    user,
    action: AUDIT_ACTIONS.MATERIAL_DELETED,
    entity: 'material',
    run: (tx) =>
      tx.material.delete({
        where: { id },
        select: {
          id: true,
          title: true,
          slug: true,
          categoryId: true,
          tags: true,
          isFeatured: true,
          coverKey: true,
          fileKey: true,
        },
      }),
    getEntityId: (material) => material.id,
    getMetadata: (material) => ({
      title: material.title,
      slug: material.slug,
      categoryId: material.categoryId,
      isFeatured: material.isFeatured,
      tags: material.tags,
      coverKey: material.coverKey,
      fileKey: material.fileKey,
    }),
  });

  revalidateMaterialCaches(material.slug);

  return material;
}
