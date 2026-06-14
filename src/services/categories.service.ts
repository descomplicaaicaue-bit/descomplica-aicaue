import { assertAdmin } from '@/lib/auth';
import { auditedAdminAction } from '@/lib/audit-middleware';
import { slugify } from '@/lib/materials-query';
import { prisma } from '@/lib/prisma';
import { AUDIT_ACTIONS } from '@/services/audit.service';
import { revalidateTag, unstable_cache } from 'next/cache';

async function listCategoriesFromDatabase() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });
}

export const listCategories = unstable_cache(listCategoriesFromDatabase, ['categories'], {
  revalidate: 300,
  tags: ['categories'],
});

export async function createCategoryForAdmin(name: string) {
  const user = await assertAdmin();

  const normalizedName = name.replace(/\s+/g, ' ').trim();

  if (!normalizedName) {
    throw new Error('Category name is required');
  }

  const slug = slugify(normalizedName);

  if (!slug) {
    throw new Error('Category slug is invalid');
  }

  const category = await auditedAdminAction({
    user,
    action: AUDIT_ACTIONS.CATEGORY_CREATED,
    entity: 'category',
    run: (tx) =>
      tx.category.create({
        data: {
          name: normalizedName,
          slug,
        },
      }),
    getEntityId: (category) => category.id,
    getMetadata: (category) => ({
      name: category.name,
      slug: category.slug,
    }),
  });

  revalidateTag('categories');

  return category;
}
