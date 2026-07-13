import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ProrrogasService } from './prorrogas.service';
import { PrismaService } from '@/database/prisma.service';
import { addDays, subDays } from 'date-fns';

describe('ProrrogasService', () => {
  let service: ProrrogasService;
  let _prismaService: PrismaService;

  const createMockContrato = (overrides = {}) => ({
    id: 'contrato-uuid-1',
    estado: 'ACTIVO',
    fechaFin: new Date('2026-12-31'),
    funcion: 'DOCENTE',
    salarioMensual: 1000,
    moneda: 'USD',
    profesor: {
      id: 'profesor-uuid-1',
      ci: '12345678901',
      nombre: 'Juan',
      apellidos: 'Pérez',
    },
    pais: { nombre: 'Venezuela' },
    ...overrides,
  });

  const createMockProrroga = (overrides = {}) => ({
    id: 'prorroga-uuid-1',
    contratoId: 'contrato-uuid-1',
    numeroProrroga: 1,
    fechaDesde: new Date('2027-01-01'),
    fechaHasta: new Date('2027-06-30'),
    motivo: 'EXTENSIÓN DE CONTRATO',
    createdBy: 'user-uuid-1',
    contrato: createMockContrato(),
    ...overrides,
  });

  const mockPrismaService: any = {
    prorroga: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    contrato: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProrrogasService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<ProrrogasService>(ProrrogasService);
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
    it('should return paginated list of prorrogas', async () => {
      mockPrismaService.prorroga.findMany.mockResolvedValue([createMockProrroga()]);
      mockPrismaService.prorroga.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by contratoId', async () => {
      mockPrismaService.prorroga.findMany.mockResolvedValue([]);
      mockPrismaService.prorroga.count.mockResolvedValue(0);

      await service.findAll({ contratoId: 'contrato-uuid-1', page: 1, limit: 10 });

      expect(mockPrismaService.prorroga.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ contratoId: 'contrato-uuid-1' }),
        }),
      );
    });
  });

  // ============================================
  // findOne() Tests
  // ============================================
  describe('findOne', () => {
    it('should return prorroga by id', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(createMockProrroga());

      const result = await service.findOne('prorroga-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when prorroga not found', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    const createDto = {
      contratoId: 'contrato-uuid-1',
      fechaDesde: new Date('2027-01-01'),
      fechaHasta: new Date('2027-06-30'),
      motivo: 'extensión de contrato',
    };

    it('should create prorroga successfully', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.prorroga.findFirst.mockResolvedValue(null);
      mockPrismaService.prorroga.create.mockResolvedValue(createMockProrroga());
      mockPrismaService.contrato.update.mockResolvedValue(
        createMockContrato({ estado: 'PRORROGADO' }),
      );

      const result = await service.create(createDto, 'user-uuid-1');

      expect(result).toBeDefined();
      expect(mockPrismaService.prorroga.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            motivo: 'EXTENSIÓN DE CONTRATO', // uppercase
            numeroProrroga: 1,
          }),
        }),
      );
    });

    it('should throw NotFoundException when contrato not found', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when contrato is CERRADO', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ estado: 'CERRADO' }),
      );

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when contrato is CANCELADO', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ estado: 'CANCELADO' }),
      );

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when fechaHasta is before fechaDesde', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());

      const invalidDto = {
        ...createDto,
        fechaDesde: new Date('2027-06-30'),
        fechaHasta: new Date('2027-01-01'),
      };

      await expect(service.create(invalidDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when prorroga starts before contrato ends', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());

      const invalidDto = {
        ...createDto,
        fechaDesde: new Date('2026-06-01'), // Before contrato fechaFin (2026-12-31)
      };

      await expect(service.create(invalidDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should increment numeroProrroga', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.prorroga.findFirst.mockResolvedValue(
        createMockProrroga({ numeroProrroga: 1 }),
      );
      mockPrismaService.prorroga.create.mockResolvedValue(
        createMockProrroga({ numeroProrroga: 2 }),
      );
      mockPrismaService.contrato.update.mockResolvedValue(createMockContrato());

      await service.create(createDto, 'user-uuid-1');

      expect(mockPrismaService.prorroga.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ numeroProrroga: 2 }),
        }),
      );
    });

    it('should update contrato estado to PRORROGADO', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.prorroga.findFirst.mockResolvedValue(null);
      mockPrismaService.prorroga.create.mockResolvedValue(createMockProrroga());
      mockPrismaService.contrato.update.mockResolvedValue(createMockContrato());

      await service.create(createDto, 'user-uuid-1');

      expect(mockPrismaService.contrato.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ estado: 'PRORROGADO' }),
        }),
      );
    });
  });

  // ============================================
  // update() Tests
  // ============================================
  describe('update', () => {
    const updateDto = {
      contratoId: 'contrato-uuid-1',
      fechaDesde: new Date('2027-01-01'),
      fechaHasta: new Date('2027-12-31'),
      motivo: 'motivo actualizado',
    };

    it('should update prorroga successfully', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(createMockProrroga());
      mockPrismaService.prorroga.update.mockResolvedValue(createMockProrroga());

      const result = await service.update('prorroga-uuid-1', updateDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when prorroga not found', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent-id', updateDto, 'user-uuid-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when contrato is CERRADO', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(
        createMockProrroga({
          contrato: createMockContrato({ estado: 'CERRADO' }),
        }),
      );

      await expect(service.update('prorroga-uuid-1', updateDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when fechaHasta is before fechaDesde', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(createMockProrroga());

      const invalidDto = {
        ...updateDto,
        fechaDesde: new Date('2027-12-31'),
        fechaHasta: new Date('2027-01-01'),
      };

      await expect(service.update('prorroga-uuid-1', invalidDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should delete prorroga successfully', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(createMockProrroga());
      mockPrismaService.prorroga.findFirst.mockResolvedValue(createMockProrroga());
      mockPrismaService.prorroga.delete.mockResolvedValue(createMockProrroga());
      mockPrismaService.contrato.update.mockResolvedValue(createMockContrato());

      await service.remove('prorroga-uuid-1');

      expect(mockPrismaService.prorroga.delete).toHaveBeenCalled();
    });

    it('should throw NotFoundException when prorroga not found', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when contrato is CERRADO', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(
        createMockProrroga({
          contrato: createMockContrato({ estado: 'CERRADO' }),
        }),
      );

      await expect(service.remove('prorroga-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when trying to delete non-last prorroga', async () => {
      mockPrismaService.prorroga.findUnique.mockResolvedValue(createMockProrroga());
      mockPrismaService.prorroga.findFirst.mockResolvedValue(
        createMockProrroga({ id: 'different-uuid' }),
      );

      await expect(service.remove('prorroga-uuid-1')).rejects.toThrow(BadRequestException);
    });
  });
});
