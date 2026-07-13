import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as path from 'path';

// PrismaClient: load directly from the generated client inside pnpm's store.
// The @prisma/client main export re-exports through .prisma/client/default → ./index,
// but TypeScript can't resolve this chain under pnpm's nested node_modules layout.
// Loading the generated index.js directly works at runtime and keeps the path
// relative to @prisma/client's package.json, so it stays stable across pnpm versions.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const generatedClientPath = path.join(
  path.dirname(require.resolve('@prisma/client/package.json')),
  '..',
  '..',
  '.prisma',
  'client',
);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { PrismaClient } = require(generatedClientPath);

@Injectable()
export class PrismaService extends (PrismaClient as { new (...args: any[]): any }) implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('Clean database only allowed in test environment');
    }

    // Limpiar tablas en orden para evitar errores de FK
    const tablas = [
      'prorrogas',
      'contratos',
      'visas',
      'pasaportes',
      'actas_extranjeria',
      'profesores',
      'importaciones_historial',
      'logs_auditoria',
      'papelera',
      'refresh_tokens',
      'usuarios',
    ];

    for (const tabla of tablas) {
      try {
        // @ts-ignore - Raw SQL execution
        await this.$executeRawUnsafe(`TRUNCATE TABLE "${tabla}" CASCADE;`);
      } catch {
        // Ignorar errores si la tabla no existe
      }
    }
  }
}
