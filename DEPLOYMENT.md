# Deploy de producao

Guia operacional para publicar o `descomplica.aicaue` em Vercel com PostgreSQL e storage S3-compatible privado.

## 1. Ambientes

Use ambientes separados para desenvolvimento, preview e producao.

- Desenvolvimento: `.env` local, banco local ou banco dev.
- Preview: variaveis no ambiente Preview da Vercel, banco separado de producao.
- Producao: variaveis no ambiente Production da Vercel, banco e buckets definitivos.

Nunca reutilize `AUTH_SECRET`, banco ou credenciais S3 de producao em dev/preview.

## 2. Variaveis obrigatorias

Configure na Vercel em `Project Settings > Environment Variables`.

Obrigatorias em Production:

```bash
DATABASE_URL=
AUTH_SECRET=
NEXT_PUBLIC_SITE_URL=
STORAGE_ENDPOINT=
STORAGE_REGION=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_FORCE_PATH_STYLE=
STORAGE_BUCKET_COVERS=
STORAGE_BUCKET_FILES=
```

Obrigatorias apenas para criar o admin inicial:

```bash
SEED_ADMIN_NAME=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

Opcional:

```bash
SENTRY_DSN=
```

Regras:

- `AUTH_SECRET` deve ter pelo menos 32 caracteres.
- `NEXT_PUBLIC_SITE_URL` deve ser a URL final com HTTPS, sem barra final.
- `DATABASE_URL` deve apontar para PostgreSQL gerenciado com SSL quando o provedor exigir.
- Buckets de storage devem permanecer privados.

Validacao local antes do deploy:

```bash
npm run env:check
```

Esse comando valida a presenca das variaveis obrigatorias, tamanho minimo de
`AUTH_SECRET`, URL HTTPS e separacao dos buckets.

## 3. PostgreSQL de producao

Provedores recomendados:

- Vercel Postgres
- Neon
- Supabase Postgres
- Railway Postgres
- AWS RDS PostgreSQL

Checklist do banco:

- Criar banco de producao.
- Habilitar SSL se o provedor exigir.
- Configurar connection pooling se o provedor oferecer.
- Inserir `DATABASE_URL` na Vercel.
- Rodar migrations com `prisma migrate deploy`, nunca `prisma migrate dev`.

Comandos locais apontando para producao:

```bash
npm install
npm run prisma:generate
npm run prisma:deploy
```

Criar admin inicial:

```bash
npm run db:seed
```

Rode o seed somente depois de definir `SEED_ADMIN_PASSWORD` com uma senha segura.

Validacoes esperadas:

- Tabelas `users`, `leads`, `materials`, `categories`, `sessions`, `audit_logs`, `upload_intents`.
- Indices de leads por `createdAt` e UTMs.
- Indice GIN em `materials.tags`.
- Triggers de `audit_logs` bloqueando `UPDATE` e `DELETE`.

## 4. Storage privado

Use S3, Cloudflare R2, Supabase Storage S3-compatible ou MinIO gerenciado.

Buckets:

```bash
materiais-capas
materiais-arquivos
```

Configuracao obrigatoria:

- Buckets privados.
- Sem ACL publica.
- Credencial com permissao minima: `PutObject`, `GetObject`, `HeadObject`.
- Escopo restrito aos dois buckets.
- CORS permitindo `PUT` a partir do dominio da aplicacao.

Exemplo CORS para S3:

```json
[
  {
    "AllowedOrigins": ["https://seu-dominio.com"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length", "Content-Type"],
    "MaxAgeSeconds": 300
  }
]
```

O app nunca usa bucket publico. Upload e leitura passam por signed URLs temporarias.

## 5. Deploy na Vercel

1. Subir o repositório para GitHub/GitLab/Bitbucket.
2. Criar projeto na Vercel.
3. Framework preset: Next.js.
4. Build command: `npm run build`.
5. Install command: padrao da Vercel.
6. Output directory: padrao Next.js.
7. Configurar variaveis de Production.
8. Executar migrations antes de promover trafego real.
9. Fazer deploy de Production.

O script `postinstall` roda `prisma generate`, garantindo Prisma Client no build.

## 6. Dominio

Na Vercel:

- Adicionar dominio final.
- Configurar DNS conforme orientacao da Vercel.
- Atualizar `NEXT_PUBLIC_SITE_URL` para o dominio final.
- Fazer redeploy depois de alterar `NEXT_PUBLIC_SITE_URL`.

Validar:

- HTTPS ativo.
- `/robots.txt` responde.
- `/sitemap.xml` responde.
- Canonical URLs usam dominio correto.

## 7. Smoke test de producao

Execute depois do deploy:

- Abrir `/`.
- Enviar um lead com UTM de teste:

```text
/?utm_source=smoke&utm_medium=deploy&utm_campaign=production-check
```

- Confirmar redirect para `/biblioteca`.
- Fazer login em `/login` com admin.
- Confirmar dashboard `/admin`.
- Confirmar lead na tabela.
- Exportar CSV em `/api/admin/leads/export`.
- Abrir `/admin/materials/upload`.
- Enviar capa e PDF pequenos.
- Abrir material publicado em `/biblioteca/[slug]`.
- Confirmar capa e arquivo via signed URL.
- Abrir `/admin/audit-logs`.
- Confirmar eventos de login, upload e exportacao.

## 8. SEO e performance

Validar:

- Home com title e description corretos.
- `/biblioteca` indexavel.
- Materiais com Open Graph e JSON-LD.
- `/sitemap.xml` lista materiais publicados.
- `/admin`, `/api`, `/login` e `/logout` bloqueados em robots.
- Imagens carregam via `next/image`.
- Paginas usam loading states.

## 9. Observabilidade

Atual:

- Logs estruturados em console.
- `captureException` preparado para plugar Sentry.
- `instrumentation.ts` reservado para inicializacao server-side.

Para ativar Sentry:

- Instalar SDK oficial.
- Configurar `SENTRY_DSN`.
- Inicializar no `instrumentation.ts`.
- Encaminhar `captureException` para o SDK.

Na Vercel, monitore:

- Build failures.
- Runtime errors.
- Function duration.
- Function invocation count.
- Logs de APIs de lead, upload e admin.

## 10. Rollback

Rollback de aplicacao:

- Usar rollback de deployment na Vercel.

Rollback de banco:

- Prisma migrations sao forward-only por padrao.
- Antes de migrations grandes, fazer snapshot/backup do banco.
- Para rollback estrutural, criar migration corretiva.

Rollback de storage:

- Buckets privados nao dependem do deploy.
- Arquivos ja enviados permanecem no storage.
- Se necessario, revogar credenciais S3 e gerar novas.

## Checklist final

- [ ] Variaveis Production configuradas na Vercel.
- [ ] Banco PostgreSQL de producao criado.
- [ ] `npm run prisma:deploy` executado com sucesso.
- [ ] Admin inicial criado com senha segura.
- [ ] Buckets privados criados.
- [ ] CORS do storage configurado.
- [ ] Dominio final configurado.
- [ ] `NEXT_PUBLIC_SITE_URL` atualizado.
- [ ] Home captura lead.
- [ ] Biblioteca carrega.
- [ ] Admin acessivel.
- [ ] Upload seguro funcionando.
- [ ] CSV protegido funcionando.
- [ ] Audit logs registrando eventos.
- [ ] `/sitemap.xml` e `/robots.txt` acessiveis.
- [ ] Logs de producao visiveis na Vercel.
