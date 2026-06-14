export const siteConfig = {
  name: 'Descomplica Ai Caue',
  title: 'Descomplica Ai Caue | Biblioteca gratuita de recursos',
  description:
    'Acesse cursos, e-books, ferramentas, templates, guias, checklists e recursos selecionados gratuitamente.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  locale: 'pt_BR',
};

export function absoluteUrl(path = '/') {
  return new URL(path, siteConfig.url).toString();
}

export function jsonLdScript(data: Record<string, unknown>) {
  return {
    __html: JSON.stringify(data).replace(/</g, '\\u003c'),
  };
}
