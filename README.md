# descomplica.aicaue

Base inicial da aplicacao SaaS Descomplica Ai Caue.

## Stack

- Next.js com App Router
- TypeScript em modo strict
- TailwindCSS
- Prisma ORM
- PostgreSQL
- Autenticacao server-side com sessoes seguras

## Como rodar

1. Instale as dependencias:

```bash
npm install
```

2. Copie o arquivo de ambiente:

```bash
cp .env.example .env
```

3. Ajuste as variaveis no `.env`:

- `DATABASE_URL`
- `AUTH_SECRET`
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD`

4. Gere o Prisma Client, rode as migrations e crie o admin inicial:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
```

5. Inicie o projeto:

```bash
npm run dev
```

O app ficara disponivel em `http://localhost:3000`.

## Rotas iniciais

- `/login`: login com email e senha
- `/logout`: encerra a sessao atual
- `/admin`: area protegida apenas para admin
- `/admin/audit-logs`: logs administrativos protegidos
- `/admin/materials/upload`: upload seguro de materiais
- `/biblioteca`: biblioteca publica de materiais
- `/biblioteca/[slug]`: visualizacao publica de material
- `/api/auth/session`: retorna apenas dados publicos da sessao
- `POST /api/leads`: captura publica de leads, com validacao e rate limit
- `GET /api/leads`: listagem protegida apenas para admin
- `POST /api/materials/[slug]/view`: incremento publico controlado de visualizacoes
- `POST /api/admin/categories`: cria categorias apenas como admin
- `POST /api/admin/materials`: cria materiais apenas como admin
- `PATCH /api/admin/materials/[id]`: edita materiais apenas como admin
- `DELETE /api/admin/materials/[id]`: exclui materiais apenas como admin
- `POST /api/admin/uploads/presign`: gera signed URL de upload apenas como admin
- `POST /api/admin/uploads/complete`: valida e conclui upload apenas como admin
- `GET /api/materials/[slug]/assets/[kind]`: redireciona para signed GET temporaria

As roles sao validadas no servidor. A API publica de sessao nao expoe role.

## Captura de leads

O endpoint publico aceita apenas criacao. A leitura de leads continua bloqueada por
middleware e por guard server-side.

Campos capturados:

- `name`
- `email`
- `phone`
- `origin`
- `referrer`
- `user-agent`
- `utm_source`
- `utm_medium`
- `utm_campaign`
- `utm_content`
- `utm_term`

A estrategia de duplicidade usa `email` unico: um novo envio com o mesmo email
atualiza os dados do lead sem retornar informacoes sensiveis ao cliente.

## Biblioteca

Categorias sao carregadas do banco pela entidade `Category`; nenhuma categoria
fica hardcoded na interface.

Materiais suportam:

- categoria dinamica
- slug publico
- tags
- destaque
- contador de visualizacoes
- paginacao
- busca por titulo, descricao, tag e categoria
- ordenacao por recentes, visualizacoes e destaque

A leitura da biblioteca e publica. Criacao e edicao ficam restritas a admin.

## Auditoria

A tabela `audit_logs` registra acoes administrativas criticas:

- login e logout admin
- criacao de categoria
- criacao, edicao e exclusao de material
- exportacao CSV de leads

Os logs sao append-only no banco: a migration cria triggers para impedir
`UPDATE` e `DELETE` em `audit_logs`. A visualizacao fica restrita a admin em
`/admin/audit-logs`.

## Storage privado

O upload de materiais usa storage S3-compatible com buckets privados:

- `materiais-capas`
- `materiais-arquivos`

Configure no `.env`:

- `STORAGE_ENDPOINT`
- `STORAGE_REGION`
- `STORAGE_ACCESS_KEY_ID`
- `STORAGE_SECRET_ACCESS_KEY`
- `STORAGE_FORCE_PATH_STYLE`
- `STORAGE_BUCKET_COVERS`
- `STORAGE_BUCKET_FILES`

Fluxo de seguranca:

1. Admin solicita uma signed URL em `/api/admin/uploads/presign`.
2. O navegador faz `PUT` direto no bucket privado usando URL assinada.
3. Admin confirma o upload em `/api/admin/uploads/complete`.
4. O backend valida tamanho, extensao, MIME e assinatura real do arquivo.
5. Apenas uploads concluidos podem ser anexados a materiais.

As signed URLs expiram em no maximo 300 segundos. Os buckets devem permanecer
privados; a leitura publica acontece via endpoint da aplicacao, que gera signed
GET temporaria. Para upload direto pelo navegador, configure CORS do bucket para
permitir `PUT` a partir do dominio da aplicacao.

## Deploy

O guia completo de producao esta em [DEPLOYMENT.md](./DEPLOYMENT.md).

Para Netlify + Supabase, use [NETLIFY_DEPLOYMENT.md](./NETLIFY_DEPLOYMENT.md).

Comandos principais:

```bash
npm run prisma:deploy
npm run build
```
