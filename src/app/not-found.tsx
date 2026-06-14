import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-md rounded-md border border-slate-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">Pagina nao encontrada</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          O conteudo pode ter sido removido ou o link pode estar incorreto.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-500"
          href="/biblioteca"
        >
          Ir para biblioteca
        </Link>
      </section>
    </main>
  );
}
