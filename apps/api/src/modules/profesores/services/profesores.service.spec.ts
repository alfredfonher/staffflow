import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { ProfesoresService } from './profesores.service';
import { PrismaService } from '@/database/prisma.service';
import { PapeleraService } from '@/modules/papelera/papelera.service';

describe('ProfesoresService', () => {
  let service: ProfesoresService;
  let _prismaService: PrismaService;
  let _papeleraService: PapeleraService;

  const createMockProfesor = (overrides = {}) => ({
    id: 'profesor-uuid-1',
    ci: '12345678901',
    nombre: 'JUAN',
    apellidos: 'PÉREZ GARCÍA',
    edad: 35,
    sexo: 'M',
    direccion: 'CALLE 123',
    provincia: { id: 'provincia-1', nombre: 'La Habana' },
    municipio: { id: 'municipio-1', nombre: 'Playa' },
    cargo: { id: 'cargo-1', nombre: 'Profesor' },
    especialidad: { id: 'esp-1', nombre: 'Matemáticas' },
    categoriaDocente: { id: 'cat-1', nombre: 'Titular' },
    paisNacimiento: null,
    pasaportes: [],
    contratos: [],
    createdAt: new Date(),
    ...overrides,
  });

  const mockPrismaService: any = {
    profesor: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    provincia: {
      findMany: jest.fn(),
    },
    municipio: {
      findMany: jest.fn(),
    },
    cargo: {
      findMany: jest.fn(),
    },
    especialidad: {
      findMany: jest.fn(),
    },
    categoriaDocente: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((fn: any) => fn(mockPrismaService)),
  };

  const mockPapeleraService: any = {
    moverAPapelera: jest.fn(),
  };

  const createImportExcelFile = async (rows: Array<Array<string | number>>) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Profesores');
    worksheet.addRow(['CI', 'Nombre', 'Apellidos', 'Edad', 'Sexo', 'Provincia', 'Municipio']);
    rows.forEach((row) => worksheet.addRow(row));

    return {
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    } as Express.Multer.File;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfesoresService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: PapeleraService, useValue: mockPapeleraService },
      ],
    }).compile();

    service = module.get<ProfesoresService>(ProfesoresService);
    _prismaService = module.get<PrismaService>(PrismaService);
    _papeleraService = module.get<PapeleraService>(PapeleraService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // findAll() Tests
  // ============================================
  describe('findAll', () => {
    it('should return paginated list of profesores', async () => {
      mockPrismaService.profesor.findMany.mockResolvedValue([createMockProfesor()]);
      mockPrismaService.profesor.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by search term', async () => {
      mockPrismaService.profesor.findMany.mockResolvedValue([]);
      mockPrismaService.profesor.count.mockResolvedValue(0);

      await service.findAll({ search: 'juan', page: 1, limit: 10 });

      expect(mockPrismaService.profesor.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it('should filter by provinciaId', async () => {
      mockPrismaService.profesor.findMany.mockResolvedValue([]);
      mockPrismaService.profesor.count.mockResolvedValue(0);

      await service.findAll({ provinciaId: 'provincia-1', page: 1, limit: 10 });

      expect(mockPrismaService.profesor.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            provinciaId: 'provincia-1',
          }),
        }),
      );
    });

    it('should filter by estadoPotencial', async () => {
      mockPrismaService.profesor.findMany.mockResolvedValue([]);
      mockPrismaService.profesor.count.mockResolvedValue(0);

      await service.findAll({ estadoPotencial: 'ACTIVO', page: 1, limit: 10 });

      expect(mockPrismaService.profesor.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            estadoPotencial: 'ACTIVO',
          }),
        }),
      );
    });

    it('should calculate pagination correctly', async () => {
      mockPrismaService.profesor.findMany.mockResolvedValue([]);
      mockPrismaService.profesor.count.mockResolvedValue(25);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(result.meta.page).toBe(2);
      expect(result.meta.totalPages).toBe(3);
    });
  });

  // ============================================
  // findOne() Tests
  // ============================================
  describe('findOne', () => {
    it('should return profesor by id', async () => {
      const mockProfesor = createMockProfesor();
      mockPrismaService.profesor.findUnique.mockResolvedValue(mockProfesor);

      const result = await service.findOne('profesor-uuid-1');

      expect(result).toEqual(mockProfesor);
    });

    it('should throw NotFoundException when profesor not found', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  // ============================================
  // create() Tests
  // ============================================
  describe('create', () => {
    const createDto = {
      ci: '12345678901',
      nombre: 'Juan',
      apellidos: 'Pérez García',
      edad: 35,
      sexo: 'MASCULINO' as const,
      estadoCivil: 'SOLTERO' as const,
      nivelIngles: 'BASICO' as const,
      direccion: 'Calle 123',
    };

    it('should create profesor successfully', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      const result = await service.create(createDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw ConflictException when CI already exists', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());

      await expect(service.create(createDto, 'user-uuid-1')).rejects.toThrow(ConflictException);
    });

    it('should normalize name fields to Title Case and remove accents', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      await service.create(createDto, 'user-uuid-1');

      expect(mockPrismaService.profesor.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nombre: 'Juan',
            apellidos: 'Perez Garcia',
          }),
        }),
      );
    });

    it('should derive direccion from X-22 address fields on create', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      await service.create(
        {
          ...createDto,
          direccion: 'Dirección manual',
          calle: '23',
          numero: '123',
          entreCalles: 'A y B',
          apto: '5B',
          localidad: 'Vedado',
        },
        'user-uuid-1',
      );

      expect(mockPrismaService.profesor.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            direccion: '23 NO. 123, ENTRE A Y B, APTO/LOCAL 5B, VEDADO',
          }),
        }),
      );
    });

    it('should keep manual direccion on create when X-22 address fields are empty', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      await service.create(
        {
          ...createDto,
          direccion: 'Dirección manual',
          calle: '',
          numero: '',
        },
        'user-uuid-1',
      );

      expect(mockPrismaService.profesor.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            direccion: 'DIRECCION MANUAL',
          }),
        }),
      );
    });

    it('should handle optional provincia and municipio', async () => {
      const dtoWithRelations = {
        ...createDto,
        provinciaId: 'provincia-1',
        municipioId: 'municipio-1',
      };
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      await service.create(dtoWithRelations, 'user-uuid-1');

      expect(mockPrismaService.profesor.create).toHaveBeenCalled();
    });
  });

  // ============================================
  // update() Tests
  // ============================================
  describe('update', () => {
    const updateDto = {
      ci: '12345678901',
      nombre: 'Carlos',
      apellidos: 'López',
      edad: 36,
      sexo: 'MASCULINO' as const,
      estadoCivil: 'SOLTERO' as const,
      nivelIngles: 'BASICO' as const,
    };

    it('should update profesor successfully', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      const result = await service.update('profesor-uuid-1', updateDto, 'user-uuid-1');

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when profesor not found', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent-id', updateDto, 'user-uuid-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when changing CI to existing one', async () => {
      const existingProfesor = createMockProfesor();
      const anotherProfesor = createMockProfesor({ id: 'other-id', ci: '98765432101' });

      mockPrismaService.profesor.findUnique
        .mockResolvedValueOnce(existingProfesor)
        .mockResolvedValueOnce(anotherProfesor);

      await expect(
        service.update('profesor-uuid-1', { ...updateDto, ci: '98765432101' }, 'user-uuid-1'),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow keeping the same CI', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      const result = await service.update(
        'profesor-uuid-1',
        { ...updateDto, ci: '12345678901' },
        'user-uuid-1',
      );

      expect(result).toBeDefined();
    });

    it('should derive direccion from X-22 address fields on update', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      await service.update(
        'profesor-uuid-1',
        {
          ...updateDto,
          carretera: 'Carretera Central',
          km: '5',
          localidad: 'Cotorro',
        },
        'user-uuid-1',
      );

      expect(mockPrismaService.profesor.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            direccion: 'CARRETERA CENTRAL, KM 5, COTORRO',
          }),
        }),
      );
    });

    it('should normalize persisted name fields to Title Case and remove accents', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      await service.update(
        'profesor-uuid-1',
        {
          ...updateDto,
          nombre: 'DRA. MARÍA   JOSÉ',
          apellidos: 'NUÑEZ-PÉREZ',
        },
        'user-uuid-1',
      );

      expect(mockPrismaService.profesor.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nombre: 'Maria Jose',
            apellidos: 'Nunez Perez',
          }),
        }),
      );
    });
  });

  // ============================================
  // importarExcel() Tests
  // ============================================
  describe('importarExcel', () => {
    beforeEach(() => {
      mockPrismaService.provincia.findMany.mockResolvedValue([
        { id: 'provincia-1', nombre: 'La Habana' },
      ]);
      mockPrismaService.municipio.findMany.mockResolvedValue([
        { id: 'municipio-1', nombre: 'Playa' },
      ]);
      mockPrismaService.cargo.findMany.mockResolvedValue([]);
      mockPrismaService.especialidad.findMany.mockResolvedValue([]);
      mockPrismaService.categoriaDocente.findMany.mockResolvedValue([]);
    });

    it('should normalize persisted name fields when updating an existing professor', async () => {
      const archivo = await createImportExcelFile([
        ['12345678901', 'MSc. MARÍA   ELENA', 'HERNÁNDEZ-RODRÍGUEZ', 35, 'F', 'La Habana', 'Playa'],
      ]);
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      const result = await service.importarExcel(archivo, 'user-uuid-1');

      expect(mockPrismaService.profesor.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nombre: 'Maria Elena',
            apellidos: 'Hernandez Rodriguez',
            updatedBy: 'user-uuid-1',
          }),
        }),
      );
      expect(result).toMatchObject({ actualizados: 1, creados: 0, errores: [] });
    });

    it('should normalize persisted name fields when creating a new professor', async () => {
      const archivo = await createImportExcelFile([
        ['12345678901', 'dr. JOSÉ   LUIS', 'PÉREZ, GARCÍA', 35, 'M', 'La Habana', 'Playa'],
      ]);
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);
      mockPrismaService.profesor.create.mockResolvedValue(createMockProfesor());

      const result = await service.importarExcel(archivo, 'user-uuid-1');

      expect(mockPrismaService.profesor.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            nombre: 'Jose Luis',
            apellidos: 'Perez Garcia',
            createdBy: 'user-uuid-1',
          }),
        }),
      );
      expect(result).toMatchObject({ actualizados: 0, creados: 1, errores: [] });
    });
  });

  // ============================================
  // remove() Tests
  // ============================================
  describe('remove', () => {
    it('should soft delete profesor via papelera', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(createMockProfesor());
      mockPapeleraService.moverAPapelera.mockResolvedValue({});
      mockPrismaService.profesor.update.mockResolvedValue(createMockProfesor());

      await service.remove('profesor-uuid-1', 'user-uuid-1');

      expect(mockPapeleraService.moverAPapelera).toHaveBeenCalled();
    });

    it('should throw NotFoundException when profesor not found', async () => {
      mockPrismaService.profesor.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id', 'user-uuid-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ============================================
  // baja potencial Tests
  // ============================================
  describe('baja potencial', () => {
    const bajaDto = {
      provinciaId: '11111111-1111-4111-8111-111111111111',
      cis: ['12345678901'],
    };

    it('should preview active professors from the imported province missing in the Excel CIs', async () => {
      const candidato = createMockProfesor({
        id: 'profesor-uuid-2',
        ci: '99999999999',
        provinciaId: bajaDto.provinciaId,
        provincia: { id: bajaDto.provinciaId, nombre: 'La Habana' },
      });
      mockPrismaService.profesor.findMany.mockResolvedValue([candidato]);

      const result = await service.previsualizarBajaPotencial(bajaDto);

      expect(mockPrismaService.profesor.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            provinciaId: { in: [bajaDto.provinciaId] },
            estadoPotencial: 'ACTIVO',
            ci: { notIn: ['12345678901'] },
          },
        }),
      );
      expect(result.candidatosBaja).toBe(1);
      expect(result.afectados).toBe(0);
      expect(result.profesores).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'profesor-uuid-2', ci: '99999999999' }),
        ]),
      );
    });

    it('should mark previewed candidates as BAJA on commit', async () => {
      const candidato = createMockProfesor({
        id: 'profesor-uuid-2',
        ci: '99999999999',
        provinciaId: bajaDto.provinciaId,
        provincia: { id: bajaDto.provinciaId, nombre: 'La Habana' },
      });
      mockPrismaService.profesor.findMany.mockResolvedValue([candidato]);
      mockPrismaService.profesor.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.confirmarBajaPotencial(bajaDto, 'user-uuid-1');

      expect(mockPrismaService.profesor.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['profesor-uuid-2'] },
          estadoPotencial: 'ACTIVO',
        },
        data: {
          estadoPotencial: 'BAJA',
          updatedBy: 'user-uuid-1',
        },
      });
      expect(result.afectados).toBe(1);
      expect(result.estadoAplicado).toBe('BAJA');
    });
  });
});
