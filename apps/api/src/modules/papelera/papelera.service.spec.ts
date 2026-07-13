import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PapeleraService } from './papelera.service';
import { PrismaService } from '@/database/prisma.service';
import { TipoRegistroPapelera } from '@/common/types/enums';

describe('PapeleraService', () => {
  let service: PapeleraService;
  let _prismaService: PrismaService;

  const createMockPapeleraItem = (overrides = {}) => ({
    id: 'papelera-uuid-1',
    tipo: TipoRegistroPapelera.PROFESOR,
    registroId: 'registro-uuid-1',
    datos: { nombre: 'Juan', apellidos: 'Pérez' },
    relacionados: null,
    eliminadoPor: 'user-uuid-1',
    nombreUsuario: 'Juan Pérez',
    motivo: 'Eliminación de prueba',
    restoredAt: null,
    restoredBy: null,
    createdAt: new Date(),
    ...overrides,
  });

  const mockPrismaService: any = {
    papelera: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    profesor: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    pasaporte: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    contrato: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    visa: {
      create: jest.fn(),
    },
    prorroga: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PapeleraService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<PapeleraService>(PapeleraService);
    _prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // moverAPapelera() Tests
  // ============================================
  describe('moverAPapelera', () => {
    it('should move record to papelera successfully', async () => {
      mockPrismaService.papelera.findFirst.mockResolvedValue(null);
      mockPrismaService.papelera.create.mockResolvedValue(createMockPapeleraItem());

      const result = await service.moverAPapelera(
        TipoRegistroPapelera.PROFESOR,
        'registro-uuid-1',
        { nombre: 'Juan' },
        'user-uuid-1',
        'Juan Pérez',
        'Motivo de prueba',
      );

      expect(result).toBeDefined();
      expect(mockPrismaService.papelera.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException when record already in papelera', async () => {
      mockPrismaService.papelera.findFirst.mockResolvedValue(createMockPapeleraItem());

      await expect(
        service.moverAPapelera(
          TipoRegistroPapelera.PROFESOR,
          'registro-uuid-1',
          { nombre: 'Juan' },
          'user-uuid-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should save related data for PROFESOR type', async () => {
      mockPrismaService.papelera.findFirst.mockResolvedValue(null);
      mockPrismaService.pasaporte.findMany.mockResolvedValue([]);
      mockPrismaService.contrato.findMany.mockResolvedValue([]);
      mockPrismaService.papelera.create.mockResolvedValue(createMockPapeleraItem());

      await service.moverAPapelera(
        TipoRegistroPapelera.PROFESOR,
        'registro-uuid-1',
        { nombre: 'Juan' },
        'user-uuid-1',
      );

      expect(mockPrismaService.pasaporte.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { profesorId: 'registro-uuid-1' },
        }),
      );
    });
  });

  // ============================================
  // findAll() Tests
  // ============================================
  describe('findAll', () => {
    it('should return paginated list of papelera items', async () => {
      const mockItems = [createMockPapeleraItem()];
      mockPrismaService.papelera.findMany.mockResolvedValue(mockItems);
      mockPrismaService.papelera.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by tipo', async () => {
      mockPrismaService.papelera.findMany.mockResolvedValue([]);
      mockPrismaService.papelera.count.mockResolvedValue(0);

      await service.findAll({ tipo: TipoRegistroPapelera.PROFESOR, page: 1, limit: 10 });

      expect(mockPrismaService.papelera.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tipo: TipoRegistroPapelera.PROFESOR,
          }),
        }),
      );
    });

    it('should only return non-restored items', async () => {
      mockPrismaService.papelera.findMany.mockResolvedValue([]);
      mockPrismaService.papelera.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10 });

      expect(mockPrismaService.papelera.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            restoredAt: null,
          }),
        }),
      );
    });

    it('should calculate pagination correctly', async () => {
      mockPrismaService.papelera.findMany.mockResolvedValue([]);
      mockPrismaService.papelera.count.mockResolvedValue(25);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(result.meta.totalPages).toBe(3);
      expect(mockPrismaService.papelera.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 }),
      );
    });
  });

  // ============================================
  // findOne() Tests
  // ============================================
  describe('findOne', () => {
    it('should return papelera item by id', async () => {
      const mockItem = createMockPapeleraItem();
      mockPrismaService.papelera.findUnique.mockResolvedValue(mockItem);

      const result = await service.findOne('papelera-uuid-1');

      expect(result).toEqual(mockItem);
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPrismaService.papelera.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // restaurar() Tests
  // ============================================
  describe('restaurar', () => {
    it('should throw BadRequestException when item already restored', async () => {
      const restoredItem = createMockPapeleraItem({ restoredAt: new Date() });
      mockPrismaService.papelera.findUnique.mockResolvedValue(restoredItem);

      await expect(service.restaurar('papelera-uuid-1', 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for unsupported tipo', async () => {
      const unsupportedItem = createMockPapeleraItem({
        tipo: 'UNSUPPORTED' as TipoRegistroPapelera,
      });
      mockPrismaService.papelera.findUnique.mockResolvedValue(unsupportedItem);

      await expect(service.restaurar('papelera-uuid-1', 'user-uuid-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  // ============================================
  // eliminarPermanente() Tests
  // ============================================
  describe('eliminarPermanente', () => {
    it('should permanently delete item', async () => {
      mockPrismaService.papelera.findUnique.mockResolvedValue(createMockPapeleraItem());
      mockPrismaService.papelera.delete.mockResolvedValue(createMockPapeleraItem());

      await service.eliminarPermanente('papelera-uuid-1');

      expect(mockPrismaService.papelera.delete).toHaveBeenCalledWith({
        where: { id: 'papelera-uuid-1' },
      });
    });
  });

  // ============================================
  // vaciarPapelera() Tests
  // ============================================
  describe('vaciarPapelera', () => {
    it('should delete all restored items', async () => {
      mockPrismaService.papelera.deleteMany.mockResolvedValue({ count: 5 });

      const result = await service.vaciarPapelera();

      expect(mockPrismaService.papelera.deleteMany).toHaveBeenCalledWith({
        where: { restoredAt: { not: null } },
      });
    });
  });
});
