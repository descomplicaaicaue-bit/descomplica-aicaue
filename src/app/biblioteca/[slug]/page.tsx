import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MaterialViewTracker } from '@/components/material-view-tracker';
import { absoluteUrl, jsonLdScript, siteConfig } from '@/lib/site';
import { getPublicMaterialBySlug } from '@/services/materials.service';

type MaterialPageProps = {
  params: {
    slug: string;
  };
};

export async function generateMetadata({ params }: MaterialPageProps): Promise<Metadata> {
  const material = await getPublicMaterialBySlug(params.slug);

  if (!material || !material.slug) {
    return {
      title: 'Material nao encontrado',
    };
  }

  const description =
    material.description?.slice(0, 155) ??
    'Material gratuito selecionado na biblioteca Descomplica Ai Caue.';
  const url = absoluteUrl(`/biblioteca/${material.slug}`);
  const coverUrl = material.coverKey
    ? absoluteUrl(`/api/materials/${material.slug}/assets/cover`)
    : undefined;

  return {
    title: material.title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: material.title,
      description,
      url,
      siteName: siteConfig.name,
      type: 'article',
      images: coverUrl
        ? [
            {
              url: coverUrl,
              width: 1200,
              height: 630,
              alt: material.title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: coverUrl ? 'summary_large_image' : 'summary',
      title: material.title,
      description,
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export default async function MaterialPage({ params }: MaterialPageProps) {
  const material = await getPublicMaterialBySlug(params.slug);

  if (!material || !material.slug) {
    notFound();
  }

  const materialSchema = {
    '@context': 'https://schema.org',
    '@type': ['Article', 'LearningResource'],
    headline: material.title,
    name: material.title,
    description: material.description ?? 'Material gratuito da biblioteca Descomplica Ai Caue.',
    url: absoluteUrl(`/biblioteca/${material.slug}`),
    datePublished: material.createdAt.toISOString(),
    keywords: material.tags.join(', '),
    isAccessibleForFree: true,
    image: material.coverKey
      ? absoluteUrl(`/api/materials/${material.slug}/assets/cover`)
      : undefined,
    about: material.category?.name,
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: absoluteUrl('/'),
    },
  };

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <MaterialViewTracker slug={material.slug} />
      <script
        dangerouslySetInnerHTML={jsonLdScript(materialSchema)}
        type="application/ld+json"
      />

      <article className="mx-auto w-full max-w-3xl">
        <Link className="text-sm font-semibold text-brand-600 hover:text-brand-500" href="/biblioteca">
          Voltar para biblioteca
        </Link>

        <div className="mt-6 rounded-md border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {material.coverKey ? (
            <Image
              alt={`Capa do material ${material.title}`}
              className="mb-6 aspect-[16/9] w-full rounded-md object-cover"
              height={675}
              priority
              src={`/api/materials/${material.slug}/assets/cover`}
              width={1200}
            />
          ) : null}

          <div className="mb-5 flex flex-wrap gap-2">
            {material.category ? (
              <Link
                className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600"
                href={`/biblioteca?category_slug=${material.category.slug}`}
              >
                {material.category.name}
              </Link>
            ) : null}

            {material.isFeatured ? (
              <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
                Destaque
              </span>
            ) : null}
          </div>

          <h1 className="text-4xl font-bold tracking-normal text-slate-950">{material.title}</h1>

          <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-500">
            <span>{material.viewCount} visualizacoes</span>
            <span>{material.createdAt.toLocaleDateString('pt-BR')}</span>
          </div>

          {material.description ? (
            <p className="mt-8 whitespace-pre-line text-base leading-8 text-slate-700">
              {material.description}
            </p>
          ) : (
            <p className="mt-8 text-base leading-8 text-slate-500">
              Este material ainda nao possui descricao detalhada.
            </p>
          )}

          {material.tags.length > 0 ? (
            <div className="mt-8 flex flex-wrap gap-2">
              {material.tags.map((tag) => (
                <Link
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:border-brand-500 hover:text-brand-600"
                  href={`/biblioteca?tags=${encodeURIComponent(tag)}`}
                  key={tag}
                >
                  {tag}
                </Link>
              ))}
            </div>
          ) : null}

          {material.fileKey ? (
            <div className="mt-8 rounded-md border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-950">Arquivo principal</p>
              <p className="mt-1 text-sm text-slate-600">
                {material.fileName ?? 'Material em PDF'}
                {material.fileSize ? ` - ${(material.fileSize / 1024 / 1024).toFixed(1)} MB` : ''}
              </p>
              <a
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
                href={`/api/materials/${material.slug}/assets/file`}
              >
                Abrir arquivo
              </a>
            </div>
          ) : null}
        </div>
      </article>
    </main>
  );
}
