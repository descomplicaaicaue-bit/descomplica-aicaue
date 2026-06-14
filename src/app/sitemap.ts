import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const materials = await prisma.material.findMany({
    where: {
      slug: { not: null },
    },
    orderBy: { updatedAt: 'desc' },
    select: {
      slug: true,
      updatedAt: true,
    },
    take: 5000,
  });

  return [
    {
      url: absoluteUrl('/'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: absoluteUrl('/biblioteca'),
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...materials
      .filter((material): material is { slug: string; updatedAt: Date } => Boolean(material.slug))
      .map((material) => ({
        url: absoluteUrl(`/biblioteca/${material.slug}`),
        lastModified: material.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
  ];
}
