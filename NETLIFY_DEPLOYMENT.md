# Deploy Netlify + Supabase

Guia para publicar o `descomplica.aicaue` em Netlify usando PostgreSQL/Supabase e storage privado S3-compatible.

## 1. Arquivos de deploy

O projeto inclui:

- `netlify.toml`
- `@netlify/plugin-nextjs`
- `postinstall` com `prisma generate`
- `prisma:deploy` com `prisma migrate deploy`
- `env:check` para validar variaveis antes do deploy

O build configurado e:

```toml
[build]
  command = "npm run build"
  publish = ".next"

[[plugins]]
  package = "@netlify/plugin-nextjs"
```

## 2. Variaveis no Netlify

Configure em:

```text
Site configuration > Environment variables
```

Obrigatorias:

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

Para criar o admin inicial:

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

- `AUTH_SECRET` precisa ter pelo menos 32 caracteres.
- `NEXT_PUBLIC_SITE_URL` deve ser a URL final HTTPS do site.
- Use valores diferentes para dev, deploy preview e producao.
- Nao coloque credenciais de producao em `.env` commitado.

## 3. Supabase PostgreSQL

Para runtime serverless, prefira `DATABASE_URL` usando o pooler do Supabase.

Recomendacao:

- `DATABASE_URL`: Supabase Pooler/Connection Pooling para o runtime Netlify.
- Migrations: rode localmente ou em job separado usando URL direta do banco.

Fluxo seguro:

```bash
npm install
npm run prisma:generate
npm run prisma:deploy
```

Depois, criar o admin inicial:

```bash
npm run db:seed
```

No Netlify, evite rodar migration automaticamente em todo build. O ideal e:

1. Rodar migrations em etapa controlada.
2. Validar schema.
3. Fazer deploy.

## 4. Supabase Storage S3-compatible

O sistema usa assinatura SigV4 propria e nao depende de SDK S3 local.

Buckets privados:

```bash
materiais-capas
materiais-arquivos
```

Permissoes minimas da credencial:

- `PutObject`
- `GetObject`
- `HeadObject`

Configure CORS para permitir upload direto do navegador:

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

Os buckets devem continuar privados. A aplicacao gera signed URLs para upload e leitura.

## 5. API routes serverless

As rotas foram mantidas compativeis com serverless:

- Sem escrita em filesystem local.
- Sem dependencia de processo persistente.
- Prisma Client singleton por instancia warm.
- Upload via signed URL direto para storage.
- Sessao baseada em cookies httpOnly e banco.

Rotas criticas:

- `POST /api/leads`
- `GET /api/auth/session`
- `/api/admin/*`
- `POST /api/admin/uploads/presign`
- `POST /api/admin/uploads/complete`
- `GET /api/materials/[slug]/assets/[kind]`

## 6. Deploy no Netlify

1. Conecte o repositorio no Netlify.
2. Build command: `npm run build`.
3. Publish directory: `.next`.
4. Confirme o plugin `@netlify/plugin-nextjs`.
5. Configure todas as variaveis de ambiente.
6. Rode migrations controladas com `npm run prisma:deploy`.
7. Faça o primeiro deploy.
8. Configure dominio customizado.
9. Atualize `NEXT_PUBLIC_SITE_URL`.
10. Faça redeploy.

## 7. Checklist pos-deploy

Validar publicamente:

- `/` carrega.
- Lead com UTM envia e redireciona para `/biblioteca`.
- `/biblioteca` lista materiais.
- `/sitemap.xml` responde.
- `/robots.txt` responde.

Validar admin:

- Login em `/login`.
- Dashboard `/admin`.
- Export CSV.
- Upload de capa e PDF em `/admin/materials/upload`.
- Material abre arquivo via signed URL.
- `/admin/audit-logs` mostra eventos.

Validar seguranca:

- `/admin` redireciona sem login.
- `GET /api/leads` sem admin retorna 401/403.
- Buckets nao permitem leitura publica direta.
- Signed URLs expiram.

## 8. Troubleshooting

Erro de Prisma no build:

- Confirme que `postinstall` executou `prisma generate`.
- Confirme que `@prisma/client` esta em dependencies.

Timeout/conexao no Supabase:

- Use connection pooling no `DATABASE_URL`.
- Reduza consultas manuais sem paginacao.
- Confirme indices aplicados com migrations.

Upload falha no navegador:

- Revise CORS do bucket.
- Confirme `STORAGE_ENDPOINT`.
- Confirme `STORAGE_FORCE_PATH_STYLE` conforme o provedor.
- Confirme MIME e extensao permitidos.

Auth falha em producao:

- Confirme `AUTH_SECRET`.
- Confirme HTTPS no dominio.
- Confirme que cookies nao estao sendo bloqueados por dominio incorreto.

SEO com dominio errado:

- Atualize `NEXT_PUBLIC_SITE_URL`.
- Faça redeploy.
