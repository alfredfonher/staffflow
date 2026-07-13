import { Test, TestingModule } from '@nestjs/testing';
import { ConfiguracionService } from './configuracion.service';
import { PrismaService } from '@/database/prisma.service';

describe('ConfiguracionService', () => {
  let service: ConfiguracionService;
  let _prismaService: PrismaService;

  const createMockConfig = (overrides = {}) => ({
    clave: 'test_key',
    valor: 'test_value',
    descripcion: 'Test description',
    updatedBy: 'user-uuid-1',
    updatedAt: new Date(),
    ...overrides,
  });

  const mockPrismaService: any = {
    configuracion: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ConfiguracionService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<ConfiguracionService>(ConfiguracionService);
    _prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // getValor() Tests
  // ============================================
  describe('getValor', () => {
    it('should return valor when config exists', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(createMockConfig());

      const result = await service.getValor('test_key');

      expect(result).toBe('test_value');
    });

    it('should return null when config not found', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(null);

      const result = await service.getValor('non_existent_key');

      expect(result).toBeNull();
    });
  });

  // ============================================
  // setValor() Tests
  // ============================================
  describe('setValor', () => {
    it('should create new config when not exists', async () => {
      mockPrismaService.configuracion.upsert.mockResolvedValue(createMockConfig());

      const result = await service.setValor('new_key', 'new_value', 'Description', 'user-uuid-1');

      expect(mockPrismaService.configuracion.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { clave: 'new_key' },
          create: expect.objectContaining({
            clave: 'new_key',
            valor: 'new_value',
          }),
        }),
      );
    });

    it('should update existing config', async () => {
      mockPrismaService.configuracion.upsert.mockResolvedValue(createMockConfig());

      await service.setValor('test_key', 'updated_value', undefined, 'user-uuid-1');

      expect(mockPrismaService.configuracion.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            valor: 'updated_value',
          }),
        }),
      );
    });
  });

  // ============================================
  // getConsecutivoContrato() Tests
  // ============================================
  describe('getConsecutivoContrato', () => {
    it('should return consecutivo when exists', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(
        createMockConfig({ valor: '5' }),
      );

      const result = await service.getConsecutivoContrato(2026);

      expect(result).toBe(5);
    });

    it('should return 0 when not exists', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(null);

      const result = await service.getConsecutivoContrato(2026);

      expect(result).toBe(0);
    });
  });

  // ============================================
  // incrementarConsecutivoContrato() Tests
  // ============================================
  describe('incrementarConsecutivoContrato', () => {
    it('should increment and return new value', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(
        createMockConfig({ valor: '5' }),
      );
      mockPrismaService.configuracion.upsert.mockResolvedValue(createMockConfig({ valor: '6' }));

      const result = await service.incrementarConsecutivoContrato(2026, 'user-uuid-1');

      expect(result).toBe(6);
    });

    it('should start from 1 when no existing consecutivo', async () => {
      mockPrismaService.configuracion.findUnique.mockResolvedValue(null);
      mockPrismaService.configuracion.upsert.mockResolvedValue(createMockConfig({ valor: '1' }));

      const result = await service.incrementarConsecutivoContrato(2026, 'user-uuid-1');

      expect(result).toBe(1);
    });
  });
});
