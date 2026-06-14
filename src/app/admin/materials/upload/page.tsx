import Link from 'next/link';
import { MaterialUploadForm } from '@/components/admin/material-upload-form';
import { requireAdmin } from '@/lib/auth';
import { listCategories } from '@/services/categories.service';

export default async function MaterialUploadPage() {
  await requireAdmin('/admin/materials/upload');
  const categories = await listCategories();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-4xl">
        <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-brand-600">Materiais</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              Upload seguro
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Envie capa e PDF para bucket privado usando URLs assinadas.
            </p>
          </div>

          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600"
            href="/admin"
          >
            Voltar ao dashboard
          </Link>
        </header>

        <div className="mt-6">
          <MaterialUploadForm categories={categories} />
        </div>
      </section>
    </main>
  );
}
