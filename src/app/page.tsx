import Link from 'next/link';
import { LeadCaptureForm } from '@/components/lead-capture-form';

const valueItems = [
  {
    title: 'Materiais atualizados',
    description: 'Conteúdos organizados para acompanhar o que importa agora.',
  },
  {
    title: 'Recursos gratuitos',
    description: 'Cursos, e-books, guias, checklists e templates em um só lugar.',
  },
  {
    title: 'Ferramentas práticas',
    description: 'Modelos e recursos prontos para aplicar no estudo, trabalho ou negócio.',
  },
  {
    title: 'Economia de tempo',
    description: 'Menos busca perdida e mais acesso ao que ajuda a produzir melhor.',
  },
  {
    title: 'Conteúdo selecionado',
    description: 'Uma curadoria simples para aprender, produzir e gerar resultados.',
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <div className="flex flex-col items-start">
          <p className="rounded-md bg-brand-50 px-3 py-1.5 text-sm font-semibold uppercase text-brand-600">
            Biblioteca gratuita de recursos, ferramentas e conteúdos
          </p>

          <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-normal text-slate-950 sm:text-5xl lg:text-6xl">
            Receba gratuitamente os melhores materiais para aprender, produzir e gerar resultados
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Acesse cursos, e-books, ferramentas, templates, guias, checklists e recursos
            selecionados.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <a
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-brand-600 px-6 py-3 text-sm font-semibold uppercase text-white transition hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
              href="#acesso-gratuito"
            >
              LIBERAR ACESSO GRATUITO
            </a>
            <Link
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-500 hover:text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
              href="/biblioteca"
            >
              Explorar biblioteca
            </Link>
          </div>
        </div>

        <div id="acesso-gratuito" className="scroll-mt-8">
          <LeadCaptureForm />
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white px-6 py-12">
        <div className="mx-auto w-full max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase text-brand-600">O que você encontra</p>
            <h2 className="mt-2 text-3xl font-bold tracking-normal text-slate-950">
              Uma biblioteca feita para sair da pesquisa e ir para a prática
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {valueItems.map((item) => (
              <article
                className="rounded-md border border-slate-200 bg-slate-50 p-5"
                key={item.title}
              >
                <h3 className="text-base font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
