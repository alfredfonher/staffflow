import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { PrismaService } from '@/database/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  let prismaService: PrismaService;

  const mockPrismaService = {
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ============================================
  // check() Tests
  // ============================================
  describe('check', () => {
    it('should return healthy status when database is connected', async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

      const result = await controller.check();

      expect(result.status).toBe('healthy');
      expect(result.services.database.healthy).toBe(true);
      expect(result.services.api.healthy).toBe(true);
      expect(result.timestamp).toBeDefined();
      expect(result.uptime).toBeDefined();
    });

    it('should throw HttpException 503 when database is disconnected', async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(new Error('Connection failed'));

      await expect(controller.check()).rejects.toThrow('Http Exception');
      try {
        await controller.check();
      } catch (err) {
        expect(err.getStatus()).toBe(503);
        expect(err.getResponse().status).toBe('unhealthy');
        expect(err.getResponse().services.database.healthy).toBe(false);
      }
    });

    it('should include version in response', async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

      const result = await controller.check();

      expect(result.version).toBeDefined();
    });
  });

  // ============================================
  // live() Tests
  // ============================================
  describe('live', () => {
    it('should return alive status', () => {
      const result = controller.live();

      expect(result.status).toBe('alive');
      expect(result.timestamp).toBeDefined();
    });

    it('should return a valid ISO timestamp', () => {
      const result = controller.live();

      expect(() => new Date(result.timestamp)).not.toThrow();
    });
  });

  // ============================================
  // ready() Tests
  // ============================================
  describe('ready', () => {
    it('should return ready status when database is connected', async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

      const result = await controller.ready();

      expect(result.status).toBe('ready');
      expect(result.timestamp).toBeDefined();
    });

    it('should return not_ready status when database is disconnected', async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(new Error('Connection failed'));

      const result = await controller.ready();

      expect(result.status).toBe('not_ready');
      expect(result.message).toBe('Database connection failed');
    });
  });

  // ============================================
  // checkDb() Tests
  // ============================================
  describe('checkDb', () => {
    it('should return healthy when database is connected', async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

      const result = await controller.checkDb();

      expect(result.healthy).toBe(true);
      expect(result.message).toBe('Connected');
    });

    it('should return unhealthy when database connection fails', async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(new Error('ECONNREFUSED'));

      const result = await controller.checkDb();

      expect(result.healthy).toBe(false);
      expect(result.message).toBe('Connection failed');
      expect(result.error).toBe('ECONNREFUSED');
    });

    it('should handle unknown errors gracefully', async () => {
      mockPrismaService.$queryRaw.mockRejectedValue('string error');

      const result = await controller.checkDb();

      expect(result.healthy).toBe(false);
      expect(result.error).toBe('Unknown error');
    });
  });
});
