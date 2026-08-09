# Box Car — Site

Site da estética automotiva **Box Car** (Rio Branco/AC): vitrine de serviços, portfólio, agendamento online e painel administrativo.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19**
- **Tailwind CSS v4** (tema dark, vermelho da logo)
- **Prisma 6** + SQLite (dev) / PostgreSQL (produção)
- **jose** (JWT para a sessão do admin)

> Atenção: o projeto usa Next.js 16, que tem breaking changes (parâmetros de rota assíncronos, `cookies()` async etc.). Leia `AGENTS.md` antes de editar.

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

**Produção:** https://boxcar-acre.vercel.app

Caso o npm reclame de scripts de instalação bloqueados (Prisma):

```bash
npm install-scripts approve prisma @prisma/engines
```

## Setup do banco (primeira vez)

```bash
npx prisma db push   # cria o schema no SQLite
npx prisma db seed   # cria serviços, horários e configurações iniciais
```

O seed cria 9 serviços com preço/duração, os dias de funcionamento (seg–sáb) e a configuração padrão do site. Depois ajuste preços/descrições pelo painel admin.

## Variáveis de ambiente (`.env`)

| Variável | Descrição |
| --- | --- |
| `DATABASE_URL` | `file:./dev.db` em dev; URL do Postgres em produção |
| `JWT_SECRET` | Segredo do cookie de sessão (troque em produção) |
| `SUPERADMIN_USERNAME` / `SUPERADMIN_PASSWORD` | Credenciais iniciais do superadmin, criadas pelo seed (dev: `superadmin` / `boxcar2026`) |

## Perfis de acesso

- **Superadmin** (`superadmin` no login inicial) — acesso total: painel, serviços, horários, reservas, configurações e gestão de usuários.
- **Admin** — criado pelo superadmin em **Usuários** — pode editar serviços (preços, descrições, ativar/desativar) e horários disponíveis.

> A senha de qualquer usuário pode ser redefinida pelo superadmin em `/admin/usuarios`.

## Painel administrativo

`/admin` — protegido por senha. Páginas:

- **Dashboard** — resumo e próximas reservas
- **Serviços** — criar/editar/desativar serviços (nome, descrição, preço, duração, destaque, SVG)
- **Horários** — dias de funcionamento, janelas de horário, incremento entre atendimentos e limite de "dia inteiro"
- **Reservas** — confirmar, cancelar e filtrar reservas
- **Configurações** — textos do site, WhatsApp, Instagram, endereço

## Agendamento

- Reserva rápida: nome, WhatsApp e veículo (sem cadastro)
- O sistema calcula os horários livres a partir da duração do serviço, das janelas (manhã/tarde, com almoço) e do incremento configurado
- Serviços acima do limite de "dia inteiro" ocupam o dia todo
- Após reservar, o cliente recebe um link `wa.me` para confirmar pelo WhatsApp

## Portfólio

Coloque as fotos em `public/portfolio/` (jpeg/png/webp). A página de portfólio as exibe automaticamente.

## Build e verificação

```bash
npm run lint
npm run build
```

## Deploy (Vercel + PostgreSQL)

1. Crie um banco PostgreSQL (Vercel Postgres, Neon, Supabase etc.).
2. No schema (`prisma/schema.prisma`), troque o provider para `postgresql`.
3. Configure no Vercel: `DATABASE_URL`, `JWT_SECRET`, `SUPERADMIN_USERNAME`, `SUPERADMIN_PASSWORD`.
4. `npx prisma db push` (ou `prisma migrate deploy`) e `npx prisma db seed` no ambiente de produção.
5. Deploy do repositório — a pasta é `boxcar/` (raiz do app).
