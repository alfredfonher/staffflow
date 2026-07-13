import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { ActasExtranjeriaService } from './actas-extranjeria.service';
import { PrismaService } from '@/database/prisma.service';

describe('ActasExtranjeriaService', () => {
  let service: ActasExtranjeriaService;
  let _prismaService: PrismaService;

  const createMockActa = (overrides = {}) => ({
    id: 'acta-uuid-1',
    numeroActa: '001',
    ano: 2026,
    profesorId: 'profesor-uuid-1',
    paisDestinoId: 'pais-uuid-1',
    fechaActa: new Date('2026-01-15'),
    funcion: 'DOCENTE',
    observaciones: null,
    createdBy: 'user-uuid-1',
    createdAt: new Date(),
    profesor: {
      id: 'profesor-uuid-1',
      nombre: 'Juan',
      apellidos: 'Pérez',
      ci: '12345678901',
    },
    paisDestino: {
      id: 'pais-uuid-1',
      nombre: 'Venezuela',
      nombreEs: 'Venezuela',
    },
    ...overrides,
  });

  const createMockProfesor = (overrides = {}) => ({
    id: 'profesor-uuid-1',
    ci: '12345678901',
    nombre: 'Juan',
    apellidos: 'Pérez García',
    ...overrides,
  });

  const createMockPais = (overrides = {}) => ({
    id: 'pais-uuid-1',
    nombre: 'Venezuela',
    nombreEs: 'Venezuela',
    ...overrides,
  });

  const mockPrismaService: any = {
    actaExtranjeria: {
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
    },
    pais: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ActasExtranjeriaService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<ActasExtranjeriaService>(ActasExtranjeriaService);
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
    it('should return paginated list of actas', async () => {
      const mockActas = [createMockActa()];
      mockPrismaService.actaExtranjeria.findMany.mockResolvedValue(mockActas);
      mockPrismaService.actaExtranjeria.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by profesorId', async () => {
      mockPrismaService.actaExtranjeria.findMany.mockResolvedValue([]);
      mockPrismaService.actaExtranjeria.count.mockResolvedValue(0);

      await service.findAll({ profesorId: 'profesor-uuid-1', page: 1, limit: 10 });

      expect(mockPrismaService.actaExtranjeria.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ profesorId: 'profesor-uuid-1' }),
        }),
      );
    });

    it('should filter by ano', async () => {
      mockPrismaService.actaExtranjeria.findMany.mockResolvedValue([]);
      mockPrismaService.actaExtranjeria.count.mockResolvedValue(0);

      await service.findAll({ ano: 2026, page: 1, limit: 10 });

      expect(mockPrismaService.actaExtranjeria.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ ano: 2026 }),
        }),
      );
    });

    it('should filter by search term', async () => {
      mockPrismaService.actaExtranjeria.findMany.mockResolvedValue([]);
      mockPrismaService.actaExtranjeria.count.mockResolvedValue(0);

      await service.findAll({ search: '001', page: 1, limit: 10 });

      expect(mockPrismaService.actaExtranjeria.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            numeroActa: { contains: '001' },
          }),
        }),
      );
    });
  });

  // ============================================
  // findById() Tests
  // ============================================
  describe('findById', () => {
    it('should return acta by id', async () => {
      const mockActa = createMockActa();
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(mockActa);

      const result = await service.findById('acta-uuid-1');

      expect(result).toEqual(mockActa);
    });

    it('should throw NotFoundException when acta not found', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(null);

      await expect(service.findById('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    const createDto = {
      numeroActa: '001',
      ano: 2026,
      profesorId: 'profesor-uuid-1',
      paisDestinoId: 'pais-uuid-1',
      fechaActa: '2026-01-15',
      funcion: 'docente',
      observaciones: 'Test',
    };

    it('should create acta successfully', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.pais.findUnique.mockResolvedValue(createMockPais());
      mockPrismaService.actaExtranjeria.create.mockResolvedValue(createMockActa());

      const result = await service.create(createDto, 'user-uuid-1');

      expect(result).toBeDefined();
      expect(mockPrismaService.actaExtranjeria.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            funcion: 'DOCENTE', // uppercase
          }),
        }),
      );
    });

    it('should throw ConflictException when numeroActa already exists for year', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(createMockActa());

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException when profesor not found', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when pais not found', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.pais.findUnique.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // update() Tests
  // ============================================
  describe('update', () => {
    const updateDto = {
      numeroActa: '002',
      ano: 2026,
      profesorId: 'profesor-uuid-1',
      paisDestinoId: 'pais-uuid-1',
      fechaActa: '2026-02-15',
      funcion: 'docente',
      observaciones: 'Updated',
    };

    it('should update acta successfully', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(createMockActa());
      mockPrismaService.actaExtranjeria.update.mockResolvedValue(createMockActa());

      const result = await service.update('acta-uuid-1', updateDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw ConflictException when new numeroActa already exists', async () => {
      const existingActa = createMockActa();
      const duplicateActa = createMockActa({ id: 'other-uuid' });

      mockPrismaService.actaExtranjeria.findUnique
        .mockResolvedValueOnce(existingActa)
        .mockResolvedValueOnce(duplicateActa);

      await expect(
        service.update('acta-uuid-1', { ...updateDto, numeroActa: '002' }, 'user-uuid-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should delete acta successfully', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(createMockActa());
      mockPrismaService.actaExtranjeria.delete.mockResolvedValue(createMockActa());

      await service.remove('acta-uuid-1');

      expect(mockPrismaService.actaExtranjeria.delete).toHaveBeenCalledWith({
        where: { id: 'acta-uuid-1' },
      });
    });

    it('should throw NotFoundException when acta not found', async () => {
      mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // getNextNumeroActa() Tests
  // ============================================
  describe('getNextNumeroActa', () => {
    it('should return 001 when no actas exist for year', async () => {
      mockPrismaService.actaExtranjeria.findFirst.mockResolvedValue(null);

      const result = await service.getNextNumeroActa(2026);

      expect(result).toBe('001');
    });

    it('should return next number when actas exist', async () => {
      mockPrismaService.actaExtranjeria.findFirst.mockResolvedValue(
        createMockActa({ numeroActa: '005' }),
      );

      const result = await service.getNextNumeroActa(2026);

      expect(result).toBe('006');
    });

    it('should pad number with zeros', async () => {
      mockPrismaService.actaExtranjeria.findFirst.mockResolvedValue(
        createMockActa({ numeroActa: '009' }),
      );

      const result = await service.getNextNumeroActa(2026);

      expect(result).toBe('010');
    });
  });
});
