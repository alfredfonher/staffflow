# StaffFlow

StaffFlow is a public portfolio demo derived from a private operations platform. It showcases a full-stack workflow for staff records, travel documents, contracts, extensions, and PDF reporting.

## Quick start

1. Create the root environment file:

```bash
cp .env.example .env
cp .env apps/api/.env
```

2. Install dependencies:

```bash
pnpm install
```

3. Start PostgreSQL on port `5003`.

4. Prepare the database:

```bash
cd apps/api
npx prisma generate
npx prisma db push
npx ts-node prisma/seed.ts
cd ../..
```

5. Start the apps:

```bash
pnpm dev
```

## Local ports

| Service | Port | URL |
|---|---:|---|
| Web | 5000 | http://localhost:5000 |
| API | 5001 | http://localhost:5001/api/v1 |
| API docs | 5001 | http://localhost:5001/api/docs |
| PostgreSQL | 5003 | localhost:5003 |

## Default seeded access

- Username: `admin`
- First login requires a password change

## What this demo includes

- Staff directory and profile management
- Passports, visas, and immigration records
- Contracts and extensions
- PDF generation and reporting workflows
- Role-aware authentication and dashboard flows

## What was intentionally removed

- Private/internal operating documentation
- Bulk import and migration-only flows not needed for the demo story
- Local runtime artifacts and debugging utilities
- Private business documents and deployment-specific files

## Tech stack

- Next.js 14
- NestJS 10
- Prisma
- PostgreSQL
- pnpm workspaces

## Useful commands

```bash
pnpm dev
pnpm build
pnpm test
pnpm test:e2e
pnpm db:setup
pnpm seed
pnpm status
```

## Portfolio note

This repository is published for evaluation and portfolio review only. The code is source-available for reading, not open source for reuse.
