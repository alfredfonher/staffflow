import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { VisasService } from './visas.service';
import { PrismaService } from '@/database/prisma.service';
import { addDays, subDays } from 'date-fns';

describe('VisasService', () => {
  let service: VisasService;
  let _prismaService: PrismaService;

  const createMockVisa = (overrides = {}) => ({
    id: 'visa-uuid-1',
    pasaporteId: 'pasaporte-uuid-1',
    tipo: 'TURISTA',
    paisEmision: 'CUBA',
    fechaEmision: new Date('2026-01-01'),
    fechaVencimiento: new Date('2026-06-30'),
    duracionDias: 180,
    numeroEntradas: 1,
    createdAt: new Date(),
    pasaporte: {
      id: 'pasaporte-uuid-1',
      profesor: {
        id: 'profesor-uuid-1',
        ci: '12345678901',
        nombre: 'Juan',
        apellidos: 'Pérez',
      },
    },
    ...overrides,
  });

  const createMockPasaporte = (overrides = {}) => ({
    id: 'pasaporte-uuid-1',
    activo: true,
    ...overrides,
  });

  const mockPrismaService: any = {
    visa: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    pasaporte: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [VisasService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<VisasService>(VisasService);
    _prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // findAll() Tests
  // ============================================
  describe('findAll', () => {
    it('should return paginated list of visas', async () => {
      mockPrismaService.visa.findMany.mockResolvedValue([createMockVisa()]);
      mockPrismaService.visa.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by pasaporteId', async () => {
      mockPrismaService.visa.findMany.mockResolvedValue([]);
      mockPrismaService.visa.count.mockResolvedValue(0);

      await service.findAll({ pasaporteId: 'pasaporte-uuid-1', page: 1, limit: 10 });

      expect(mockPrismaService.visa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ pasaporteId: 'pasaporte-uuid-1' }),
        }),
      );
    });

    it('should filter by estado=vencidas', async () => {
      mockPrismaService.visa.findMany.mockResolvedValue([]);
      mockPrismaService.visa.count.mockResolvedValue(0);

      await service.findAll({ estado: 'vencidas', page: 1, limit: 10 });

      expect(mockPrismaService.visa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fechaVencimiento: { lt: expect.any(Date) },
          }),
        }),
      );
    });

    it('should filter by estado=proximas', async () => {
      mockPrismaService.visa.findMany.mockResolvedValue([]);
      mockPrismaService.visa.count.mockResolvedValue(0);

      await service.findAll({ estado: 'proximas', page: 1, limit: 10 });

      expect(mockPrismaService.visa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fechaVencimiento: {
              gte: expect.any(Date),
              lte: expect.any(Date),
            },
          }),
        }),
      );
    });

    it('should filter by estado=activas', async () => {
      mockPrismaService.visa.findMany.mockResolvedValue([]);
      mockPrismaService.visa.count.mockResolvedValue(0);

      await service.findAll({ estado: 'activas', page: 1, limit: 10 });

      expect(mockPrismaService.visa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            fechaVencimiento: { gte: expect.any(Date) },
          }),
        }),
      );
    });
  });

  // ============================================
  // findOne() Tests
  // ============================================
  describe('findOne', () => {
    it('should return visa by id', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(createMockVisa());

      const result = await service.findOne('visa-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when visa not found', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    const createDto = {
      pasaporteId: 'pasaporte-uuid-1',
      tipo: 'turista',
      paisEmision: 'cuba',
      fechaEmision: new Date('2026-01-01'),
      fechaVencimiento: new Date('2026-06-30'),
      duracionDias: 180,
      numeroEntradas: 1,
    };

    it('should create visa successfully', async () => {
      mockPrismaService.pasaporte.findUnique.mockResolvedValue(createMockPasaporte());
      mockPrismaService.visa.create.mockResolvedValue(createMockVisa());

      const result = await service.create(createDto, 'user-uuid-1');

      expect(result).toBeDefined();
      expect(mockPrismaService.visa.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tipo: 'TURISTA', // uppercase
            paisEmision: 'CUBA', // uppercase
          }),
        }),
      );
    });

    it('should throw NotFoundException when pasaporte not found', async () => {
      mockPrismaService.pasaporte.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when pasaporte is inactive', async () => {
      mockPrismaService.pasaporte.findUnique.mockResolvedValue(
        createMockPasaporte({ activo: false }),
      );

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when fechaVencimiento is before fechaEmision', async () => {
      mockPrismaService.pasaporte.findUnique.mockResolvedValue(createMockPasaporte());

      const invalidDto = {
        ...createDto,
        fechaEmision: new Date('2026-06-30'),
        fechaVencimiento: new Date('2026-01-01'),
      };

      await expect(service.create(invalidDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should use default values for duracionDias and numeroEntradas', async () => {
      mockPrismaService.pasaporte.findUnique.mockResolvedValue(createMockPasaporte());
      mockPrismaService.visa.create.mockResolvedValue(createMockVisa());

      const dtoWithoutDefaults = {
        pasaporteId: 'pasaporte-uuid-1',
        tipo: 'turista',
        paisEmision: 'cuba',
        fechaEmision: new Date('2026-01-01'),
        fechaVencimiento: new Date('2026-06-30'),
      };

      await service.create(dtoWithoutDefaults, 'user-uuid-1');

      expect(mockPrismaService.visa.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            duracionDias: 30, // default
            numeroEntradas: 1, // default
          }),
        }),
      );
    });
  });

  // ============================================
  // update() Tests
  // ============================================
  describe('update', () => {
    const updateDto = {
      pasaporteId: 'pasaporte-uuid-1',
      tipo: 'trabajo',
      paisEmision: 'venezuela',
      fechaEmision: new Date('2026-01-01'),
      fechaVencimiento: new Date('2026-12-31'),
    };

    it('should update visa successfully', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(createMockVisa());
      mockPrismaService.visa.update.mockResolvedValue(createMockVisa());

      const result = await service.update('visa-uuid-1', updateDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when visa not found', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent-id', updateDto, 'user-uuid-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when fechaVencimiento is before fechaEmision', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(createMockVisa());

      const invalidDto = {
        ...updateDto,
        fechaEmision: new Date('2026-12-31'),
        fechaVencimiento: new Date('2026-01-01'),
      };

      await expect(service.update('visa-uuid-1', invalidDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should delete visa successfully', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(createMockVisa());
      mockPrismaService.visa.delete.mockResolvedValue(createMockVisa());

      await service.remove('visa-uuid-1');

      expect(mockPrismaService.visa.delete).toHaveBeenCalledWith({
        where: { id: 'visa-uuid-1' },
      });
    });

    it('should throw NotFoundException when visa not found', async () => {
      mockPrismaService.visa.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });
});
