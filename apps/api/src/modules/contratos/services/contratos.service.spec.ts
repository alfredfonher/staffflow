import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { ContratosService } from './contratos.service';
import { PrismaService } from '@/database/prisma.service';

describe('ContratosService', () => {
  let service: ContratosService;
  let _prismaService: PrismaService;

  const createMockContrato = (overrides = {}) => ({
    id: 'contrato-uuid-1',
    profesorId: 'profesor-uuid-1',
    paisId: 'pais-uuid-1',
    numeroConsecutivo: 1,
    ano: 2026,
    fechaInicio: new Date('2026-01-01'),
    fechaFin: new Date('2026-12-31'),
    funcion: 'DOCENTE',
    centroTrabajo: 'ESCUELA NACIONAL',
    estado: 'ACTIVO',
    createdBy: 'user-uuid-1',
    profesor: {
      id: 'profesor-uuid-1',
      ci: '12345678901',
      nombre: 'Juan',
      apellidos: 'Pérez',
    },
    pais: { id: 'pais-uuid-1', nombre: 'Venezuela' },
    prorrogas: [],
    ...overrides,
  });

  const createMockProfesor = (overrides = {}) => ({
    id: 'profesor-uuid-1',
    ci: '12345678901',
    nombre: 'Juan',
    apellidos: 'Pérez García',
    estadoPotencial: 'CONTRATADO',
    ...overrides,
  });

  const mockPrismaService: any = {
    contrato: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    profesor: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((fn: any) => fn(mockPrismaService)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContratosService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<ContratosService>(ContratosService);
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
    it('should return paginated list of contratos', async () => {
      mockPrismaService.contrato.findMany.mockResolvedValue([createMockContrato()]);
      mockPrismaService.contrato.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by profesorId', async () => {
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.count.mockResolvedValue(0);

      await service.findAll({ profesorId: 'profesor-uuid-1', page: 1, limit: 10 });

      expect(mockPrismaService.contrato.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ profesorId: 'profesor-uuid-1' }),
        }),
      );
    });

    it('should filter by estado', async () => {
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.count.mockResolvedValue(0);

      await service.findAll({ estado: 'ACTIVO', page: 1, limit: 10 });

      expect(mockPrismaService.contrato.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ estado: 'ACTIVO' }),
        }),
      );
    });

    it('should filter by ano', async () => {
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.count.mockResolvedValue(0);

      await service.findAll({ ano: 2026, page: 1, limit: 10 });

      expect(mockPrismaService.contrato.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ ano: 2026 }),
        }),
      );
    });
  });

  // ============================================
  // findOne() Tests
  // ============================================
  describe('findOne', () => {
    it('should return contrato by id', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());

      const result = await service.findOne('contrato-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when contrato not found', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    const createDto = {
      profesorId: 'profesor-uuid-1',
      paisId: 'pais-uuid-1',
      fechaInicio: new Date('2026-01-01'),
      fechaFin: new Date('2026-12-31'),
      funcion: 'docente',
      centroTrabajo: 'escuela nacional',
      salarioMensual: '1000.00',
      moneda: 'USD',
    };

    it('should create contrato successfully', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.findFirst.mockResolvedValue(null);
      mockPrismaService.contrato.create.mockResolvedValue(createMockContrato());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      const result = await service.create(createDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw BadRequestException when fechaFin is before fechaInicio', async () => {
      const invalidDto = {
        ...createDto,
        fechaInicio: new Date('2026-12-31'),
        fechaFin: new Date('2026-01-01'),
      };

      await expect(service.create(invalidDto, 'user-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when profesor not found', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when overlapping contract exists', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.contrato.findMany.mockResolvedValue([createMockContrato()]);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(ConflictException);
    });

    it('should generate consecutive number for the year', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.findFirst.mockResolvedValue(
        createMockContrato({ numeroConsecutivo: 5 }),
      );
      mockPrismaService.contrato.create.mockResolvedValue(
        createMockContrato({ numeroConsecutivo: 6 }),
      );
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      await service.create(createDto, 'user-uuid-1');

      expect(mockPrismaService.contrato.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            numeroConsecutivo: 6,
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
      profesorId: 'profesor-uuid-1',
      paisId: 'pais-uuid-1',
      fechaInicio: new Date('2026-01-01'),
      fechaFin: new Date('2026-12-31'),
      funcion: 'docente',
      centroTrabajo: 'escuela actualizada',
    };

    it('should update contrato successfully', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.update.mockResolvedValue(createMockContrato());

      const result = await service.update('contrato-uuid-1', updateDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when contrato not found', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent-id', updateDto, 'user-uuid-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when contrato is CERRADO', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ estado: 'CERRADO' }),
      );

      await expect(service.update('contrato-uuid-1', updateDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should delete contrato without prorrogas', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.contrato.delete.mockResolvedValue(createMockContrato());

      await service.remove('contrato-uuid-1');

      expect(mockPrismaService.contrato.delete).toHaveBeenCalled();
    });

    it('should throw BadRequestException when contrato has prorrogas', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ prorrogas: [{ id: 'prorroga-1' }] }),
      );

      await expect(service.remove('contrato-uuid-1')).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when contrato not found', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // cerrar() Tests
  // ============================================
  describe('cerrar', () => {
    const cerrarDto = {
      fechaCierre: new Date('2026-06-30'),
      motivoCierre: 'Finalización anticipada',
    };

    it('should close contrato successfully', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(createMockContrato());
      mockPrismaService.contrato.update.mockResolvedValue(
        createMockContrato({ estado: 'CERRADO' }),
      );

      const result = await service.cerrar('contrato-uuid-1', cerrarDto, 'user-uuid-1');

      expect(result.estado).toBe('CERRADO');
    });

    it('should throw BadRequestException when already closed', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ estado: 'CERRADO' }),
      );

      await expect(service.cerrar('contrato-uuid-1', cerrarDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when cancelled', async () => {
      mockPrismaService.contrato.findUnique.mockResolvedValue(
        createMockContrato({ estado: 'CANCELADO' }),
      );

      await expect(service.cerrar('contrato-uuid-1', cerrarDto, 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
