# StaffFlow

StaffFlow is a public portfolio demo derived from a private operations platform. This pnpm monorepo contains a NestJS API, a Next.js web app, and Prisma-backed data workflows.

This public slice focuses on:
- staff records
- passports and visas
- contracts and extensions
- PDF reporting workflows

Removed from the portfolio demo:
- private/internal operating documentation
- bulk import and migration-only flows
- local runtime artifacts and debugging utilities
- private business documents

## Tech stack

- Next.js 14
- NestJS 10
- Prisma
- PostgreSQL
- pnpm workspaces

## Local setup

1. Copy the environment template:

```bash
cp .env.example .env
```

2. Install dependencies:

```bash
pnpm install
```

3. Build the applications:

```bash
pnpm build
```

4. Start the local stack:

```bash
pnpm startup:clean
```

For a normal restart after the initial setup:

```bash
pnpm startup:resume
```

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

This repository is published for evaluation and portfolio review only. The code is not offered as open source software.
