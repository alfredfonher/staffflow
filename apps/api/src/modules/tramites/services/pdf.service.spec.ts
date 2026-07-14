import { Test, TestingModule } from '@nestjs/testing';
import { PdfService } from './pdf.service';
import { PrismaService } from '@/database/prisma.service';
import { PdfGeneratorService } from './pdf-generator.service';

describe('PdfService', () => {
  let service: PdfService;

  const mockPdfGenerator = {
    generarActaExtranjeria: jest.fn(),
  };

  const mockPrismaService: any = {
    actaExtranjeria: {
      findUnique: jest.fn(),
    },
    pasaporte: {
      findUnique: jest.fn(),
    },
    contrato: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PdfService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: PdfGeneratorService, useValue: mockPdfGenerator },
      ],
    }).compile();

    service = module.get<PdfService>(PdfService);
    jest.clearAllMocks();
  });

  it('should pick the newest active passport for acta generation', async () => {
    mockPrismaService.actaExtranjeria.findUnique.mockResolvedValue({
      id: 'acta-1',
      fechaActa: new Date('2026-06-01'),
      organismo: 'STAFFFLOW',
      clave: 'X-22',
      numeroActa: '15',
      ano: 2026,
      esSalida: true,
      funcion: 'docente',
      paisDestino: { nombreEs: 'México' },
      profesor: {
        nombre: 'Juan',
        apellidos: 'Pérez',
        provincia: { nombre: 'Granma' },
        municipio: { nombre: 'Bayamo' },
        pasaportes: [
          { tipo: 'O', activo: true, createdAt: new Date('2025-01-01') },
          { tipo: 'P', activo: true, createdAt: new Date('2024-01-01') },
        ],
      },
    });
    mockPdfGenerator.generarActaExtranjeria.mockResolvedValue(Buffer.from('pdf'));

    await service.generarActaExtranjeriaPdf('acta-1');

    expect(mockPrismaService.actaExtranjeria.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'acta-1' },
        include: expect.objectContaining({
          profesor: expect.objectContaining({
            include: expect.objectContaining({
              pasaportes: expect.objectContaining({
                where: { activo: true },
                take: 1,
                orderBy: { createdAt: 'desc' },
              }),
            }),
          }),
        }),
      }),
    );

    expect(mockPdfGenerator.generarActaExtranjeria).toHaveBeenCalledWith(
      expect.objectContaining({
        esOficial: true,
        esMarino: false,
        esCorriente: false,
        funcion: 'DOCENTE',
      }),
    );
  });

  it('should map passport type flags deterministically for passport-based acta', async () => {
    mockPrismaService.pasaporte.findUnique.mockResolvedValue({
      id: 'pasaporte-1',
      tipo: 'M',
      numero: 'A123',
      numeroArchivo: 'ARCH-1',
      profesor: {
        nombre: 'Ana',
        apellidos: 'Gómez',
        cargo: { nombre: 'Docente' },
        especialidad: { nombre: 'Matemática' },
        provincia: { nombre: 'Granma' },
        municipio: { nombre: 'Bayamo' },
      },
    });
    mockPdfGenerator.generarActaExtranjeria.mockResolvedValue(Buffer.from('pdf'));

    await service.generarActaExtranjeriaPasaporte('pasaporte-1');

    expect(mockPrismaService.pasaporte.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'pasaporte-1' },
      }),
    );

    expect(mockPdfGenerator.generarActaExtranjeria).toHaveBeenCalledWith(
      expect.objectContaining({
        esOficial: false,
        esMarino: true,
        esCorriente: false,
        funcion: 'DOCENTE',
        numeroActa: 'ARCH-1',
      }),
    );
  });
});
