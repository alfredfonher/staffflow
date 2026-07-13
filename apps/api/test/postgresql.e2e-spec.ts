/**
 * E2E tests for the configured PostgreSQL database.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('PostgreSQL E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    
    prisma = app.get<PrismaService>(PrismaService);
    
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Database Connection', () => {
    it('should connect to PostgreSQL database', async () => {
      const result = await prisma.$queryRaw`SELECT 1 as test`;
      expect(result).toBeDefined();
    });

    it('should have required tables', async () => {
      const tables = await prisma.$queryRaw`
        SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public'
      `;
      const tableNames = (tables as any[]).map(t => t.name);
      
      expect(tableNames).toContain('usuarios');
      expect(tableNames).toContain('profesores');
      expect(tableNames).toContain('contratos');
      expect(tableNames).toContain('pasaportes');
    });
  });

  describe('Authentication', () => {
    it('should login with admin credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'admin',
          password: 'Admin123!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      authToken = response.body.accessToken;
    });

    it('should reject invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          username: 'admin',
          password: 'wrongpassword',
        })
        .expect(401);
    });
  });

  describe('CRUD Operations', () => {
    let createdProfesorId: string;

    it('should create a profesor (with name normalization)', async () => {
      const response = await request(app.getHttpServer())
        .post('/profesores')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          ci: '12345678901',
          nombre: 'Test',
          apellidos: 'Profesor',
          email: 'test@test.com',
          telefonoMovil: '12345678',
        })
        .expect(201);

      createdProfesorId = response.body.id;
      // normalizeName('Test') → 'Test' (title case)
      expect(response.body.nombre).toBe('Test');
    });

    it('should get profesor by id', async () => {
      const response = await request(app.getHttpServer())
        .get(`/profesores/${createdProfesorId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.id).toBe(createdProfesorId);
    });

    it('should update profesor (with name normalization)', async () => {
      const response = await request(app.getHttpServer())
        .put(`/profesores/${createdProfesorId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          ci: '12345678901',
          nombre: 'Updated',
          apellidos: 'Profesor',
        })
        .expect(200);

      // normalizeName('Updated') → 'Updated' (title case)
      expect(response.body.nombre).toBe('Updated');
    });

    it('should list profesores', async () => {
      const response = await request(app.getHttpServer())
        .get('/profesores')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should delete profesor (soft delete)', async () => {
      await request(app.getHttpServer())
        .delete(`/profesores/${createdProfesorId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // Verify it's in papelera
      const papelera = await prisma.papelera.findFirst({
        where: { registroId: createdProfesorId },
      });
      expect(papelera).toBeTruthy();
    });
  });

  describe('Nomencladores', () => {
    it('should get paises', async () => {
      const response = await request(app.getHttpServer())
        .get('/nomencladores/paises')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should get provincias', async () => {
      const response = await request(app.getHttpServer())
        .get('/nomencladores/provincias')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should get cargos', async () => {
      const response = await request(app.getHttpServer())
        .get('/nomencladores/cargos')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});
