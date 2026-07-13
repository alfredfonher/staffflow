import { Test, TestingModule } from '@nestjs/testing';
import { NomencladoresService } from './nomencladores.service';
import { PrismaService } from '@/database/prisma.service';

describe('NomencladoresService', () => {
  let service: NomencladoresService;
  let _prismaService: PrismaService;

  const createMockProvincia = (overrides = {}) => ({
    id: 'provincia-uuid-1',
    nombre: 'La Habana',
    activo: true,
    municipios: [],
    ...overrides,
  });

  const createMockMunicipio = (overrides = {}) => ({
    id: 'municipio-uuid-1',
    nombre: 'Playa',
    provinciaId: 'provincia-uuid-1',
    activo: true,
    provincia: createMockProvincia(),
    ...overrides,
  });

  const createMockPais = (overrides = {}) => ({
    id: 'pais-uuid-1',
    nombre: 'Cuba',
    nombreEs: 'Cuba',
    activo: true,
    ...overrides,
  });

  const createMockCargo = (overrides = {}) => ({
    id: 'cargo-uuid-1',
    nombre: 'Profesor',
    activo: true,
    ...overrides,
  });

  const createMockEspecialidad = (overrides = {}) => ({
    id: 'especialidad-uuid-1',
    nombre: 'Matemáticas',
    activo: true,
    ...overrides,
  });

  const createMockCategoriaDocente = (overrides = {}) => ({
    id: 'categoria-uuid-1',
    nombre: 'Titular',
    activo: true,
    ...overrides,
  });

  const mockPrismaService: any = {
    provincia: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    municipio: {
      findMany: jest.fn(),
    },
    pais: {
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [NomencladoresService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<NomencladoresService>(NomencladoresService);
    _prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ============================================
  // getProvincias() Tests
  // ============================================
  describe('getProvincias', () => {
    it('should return list of active provinces with municipalities', async () => {
      const mockProvincias = [
        createMockProvincia({
          municipios: [createMockMunicipio()],
        }),
      ];
      mockPrismaService.provincia.findMany.mockResolvedValue(mockProvincias);

      const result = await service.getProvincias();

      expect(result).toHaveLength(1);
      expect(result[0].municipios).toBeDefined();
      expect(mockPrismaService.provincia.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { activo: true },
          orderBy: { nombre: 'asc' },
        }),
      );
    });

    it('should return empty array when no provinces', async () => {
      mockPrismaService.provincia.findMany.mockResolvedValue([]);

      const result = await service.getProvincias();

      expect(result).toEqual([]);
    });
  });

  // ============================================
  // getMunicipios() Tests
  // ============================================
  describe('getMunicipios', () => {
    it('should return list of active municipalities with province', async () => {
      const mockMunicipios = [createMockMunicipio()];
      mockPrismaService.municipio.findMany.mockResolvedValue(mockMunicipios);

      const result = await service.getMunicipios();

      expect(result).toHaveLength(1);
      expect(result[0].provincia).toBeDefined();
      expect(mockPrismaService.municipio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { activo: true },
          orderBy: { nombre: 'asc' },
        }),
      );
    });
  });

  // ============================================
  // getMunicipiosByProvincia() Tests
  // ============================================
  describe('getMunicipiosByProvincia', () => {
    it('should return municipalities for a specific province', async () => {
      const mockMunicipios = [createMockMunicipio()];
      mockPrismaService.municipio.findMany.mockResolvedValue(mockMunicipios);
      mockPrismaService.provincia.findUnique.mockResolvedValue(createMockProvincia());

      const result = await service.getMunicipiosByProvincia('provincia-uuid-1');

      expect(result).toHaveLength(1);
      expect(mockPrismaService.municipio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { provinciaId: 'provincia-uuid-1', activo: true },
        }),
      );
    });

    it('should return empty array when no municipalities found', async () => {
      mockPrismaService.municipio.findMany.mockResolvedValue([]);
      mockPrismaService.provincia.findUnique.mockResolvedValue(createMockProvincia());

      const result = await service.getMunicipiosByProvincia('provincia-uuid-1');

      expect(result).toEqual([]);
    });
  });

  // ============================================
  // getPaises() Tests
  // ============================================
  describe('getPaises', () => {
    it('should return list of active countries', async () => {
      const mockPaises = [createMockPais()];
      mockPrismaService.pais.findMany.mockResolvedValue(mockPaises);

      const result = await service.getPaises();

      expect(result).toHaveLength(1);
      expect(mockPrismaService.pais.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { activo: true },
          orderBy: { nombre: 'asc' },
        }),
      );
    });
  });

  // ============================================
  // getCargos() Tests
  // ============================================
  describe('getCargos', () => {
    it('should return list of active cargos', async () => {
      const mockCargos = [createMockCargo()];
      mockPrismaService.cargo.findMany.mockResolvedValue(mockCargos);

      const result = await service.getCargos();

      expect(result).toHaveLength(1);
    });
  });

  // ============================================
  // getEspecialidades() Tests
  // ============================================
  describe('getEspecialidades', () => {
    it('should return list of active especialidades', async () => {
      const mockEspecialidades = [createMockEspecialidad()];
      mockPrismaService.especialidad.findMany.mockResolvedValue(mockEspecialidades);

      const result = await service.getEspecialidades();

      expect(result).toHaveLength(1);
    });
  });

  // ============================================
  // getCategoriasDocentes() Tests
  // ============================================
  describe('getCategoriasDocentes', () => {
    it('should return list of active categorias docentes', async () => {
      const mockCategorias = [createMockCategoriaDocente()];
      mockPrismaService.categoriaDocente.findMany.mockResolvedValue(mockCategorias);

      const result = await service.getCategoriasDocentes();

      expect(result).toHaveLength(1);
    });
  });
});
