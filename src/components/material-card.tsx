import Link from 'next/link';
import Image from 'next/image';

type MaterialCardProps = {
  material: {
    title: string;
    slug: string | null;
    description: string | null;
    tags: string[];
    isFeatured?: boolean;
    viewCount: number;
    coverKey?: string | null;
    category: {
      name: string;
      slug: string;
    } | null;
  };
};

export function MaterialCard({ material }: MaterialCardProps) {
  const href = material.slug ? `/biblioteca/${material.slug}` : '/biblioteca';

  return (
    <article className="flex h-full flex-col rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      {material.coverKey && material.slug ? (
        <Link className="mb-4 block overflow-hidden rounded-md bg-slate-100" href={href}>
          <Image
            alt={`Capa do material ${material.title}`}
            className="aspect-[16/9] w-full object-cover"
            height={360}
            loading="lazy"
            sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
            src={`/api/materials/${material.slug}/assets/cover`}
            width={640}
          />
        </Link>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center gap-2">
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

      <h3 className="text-lg font-semibold leading-7 text-slate-950">
        <Link href={href}>{material.title}</Link>
      </h3>

      {material.description ? (
        <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
          {material.description}
        </p>
      ) : null}

      {material.tags.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {material.tags.slice(0, 4).map((tag) => (
            <Link
              className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:border-brand-500 hover:text-brand-600"
              href={`/biblioteca?tags=${encodeURIComponent(tag)}`}
              key={tag}
            >
              {tag}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between pt-5 text-xs text-slate-500">
        <span>{material.viewCount} visualizacoes</span>
        <Link className="font-semibold text-brand-600 hover:text-brand-500" href={href}>
          Ver material
        </Link>
      </div>
    </article>
  );
}
