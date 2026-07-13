import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { FirmasAutorizadasService } from './firmas-autorizadas.service';
import { PrismaService } from '@/database/prisma.service';

describe('FirmasAutorizadasService', () => {
  let service: FirmasAutorizadasService;
  let _prismaService: PrismaService;

  const createMockFirma = (overrides = {}) => ({
    id: 'firma-uuid-1',
    nombre: 'JUAN',
    apellidos: 'PÉREZ GARCÍA',
    cargo: 'DIRECTOR',
    activa: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const mockPrismaService: any = {
    firmaAutorizada: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FirmasAutorizadasService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<FirmasAutorizadasService>(FirmasAutorizadasService);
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
    it('should return list of firmas without filters', async () => {
      const mockFirmas = [createMockFirma()];
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue(mockFirmas);

      const result = await service.findAll();

      expect(result).toHaveLength(1);
      expect(mockPrismaService.firmaAutorizada.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('should filter by activa status', async () => {
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue([]);

      await service.findAll({ activa: true });

      expect(mockPrismaService.firmaAutorizada.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ activa: true }),
        }),
      );
    });

    it('should filter by search term (case insensitive)', async () => {
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue([]);

      await service.findAll({ search: 'juan' });

      expect(mockPrismaService.firmaAutorizada.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { nombre: { contains: 'JUAN' } },
              { apellidos: { contains: 'JUAN' } },
              { cargo: { contains: 'JUAN' } },
            ]),
          }),
        }),
      );
    });
  });

  // ============================================
  // findAllActivas() Tests
  // ============================================
  describe('findAllActivas', () => {
    it('should return only active firmas', async () => {
      const mockFirmas = [createMockFirma({ activa: true })];
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue(mockFirmas);

      const result = await service.findAllActivas();

      expect(result).toHaveLength(1);
      expect(mockPrismaService.firmaAutorizada.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { activa: true },
        }),
      );
    });
  });

  // ============================================
  // findById() Tests
  // ============================================
  describe('findById', () => {
    it('should return firma by id', async () => {
      const mockFirma = createMockFirma();
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(mockFirma);

      const result = await service.findById('firma-uuid-1');

      expect(result).toEqual(mockFirma);
    });

    it('should throw NotFoundException when firma not found', async () => {
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(null);

      await expect(service.findById('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    it('should create firma with uppercase values', async () => {
      const createDto = {
        nombre: 'juan',
        apellidos: 'pérez',
        cargo: 'director',
        activa: true,
      };
      mockPrismaService.firmaAutorizada.create.mockResolvedValue(createMockFirma());

      await service.create(createDto);

      expect(mockPrismaService.firmaAutorizada.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nombre: 'JUAN',
            apellidos: 'PÉREZ',
            cargo: 'DIRECTOR',
          }),
        }),
      );
    });
  });

  // ============================================
  // update() Tests
  // ============================================
  describe('update', () => {
    it('should update firma with uppercase values', async () => {
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(createMockFirma());
      mockPrismaService.firmaAutorizada.update.mockResolvedValue(createMockFirma());

      await service.update('firma-uuid-1', {
        nombre: 'carlos',
        apellidos: 'garcía',
        cargo: 'subdirector',
      });

      expect(mockPrismaService.firmaAutorizada.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ nombre: 'CARLOS' }),
        }),
      );
    });

    it('should throw NotFoundException when firma not found', async () => {
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(null);

      await expect(
        service.update('non-existent-id', { nombre: 'test', apellidos: 'test', cargo: 'test' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should delete firma', async () => {
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(createMockFirma());
      mockPrismaService.firmaAutorizada.delete.mockResolvedValue(createMockFirma());

      await service.remove('firma-uuid-1');

      expect(mockPrismaService.firmaAutorizada.delete).toHaveBeenCalledWith({
        where: { id: 'firma-uuid-1' },
      });
    });

    it('should throw NotFoundException when firma not found', async () => {
      mockPrismaService.firmaAutorizada.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // getFirmasParaDocumento() Tests
  // ============================================
  describe('getFirmasParaDocumento', () => {
    it('should return first 2 active firmas', async () => {
      const mockFirmas = [
        createMockFirma({ id: 'firma-1' }),
        createMockFirma({ id: 'firma-2', nombre: 'MARÍA' }),
      ];
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue(mockFirmas);

      const result = await service.getFirmasParaDocumento();

      expect(result.firma1).toBeDefined();
      expect(result.firma2).toBeDefined();
    });

    it('should throw NotFoundException when less than 2 firmas', async () => {
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue([createMockFirma()]);

      await expect(service.getFirmasParaDocumento()).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when no firmas', async () => {
      mockPrismaService.firmaAutorizada.findMany.mockResolvedValue([]);

      await expect(service.getFirmasParaDocumento()).rejects.toThrow(NotFoundException);
    });
  });
});
