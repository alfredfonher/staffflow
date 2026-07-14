import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PDFDocument, PDFFont, PDFImage, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { PrismaService } from '@/database/prisma.service';
import { GenerarSolicitudDto } from '../dto/pasaporte.dto';
import { PdfGeneratorService } from './pdf-generator.service';

type PdfColor = ReturnType<typeof rgb>;

type DrawTextOptions = {
  page: PDFPage;
  font: PDFFont;
  fontBold: PDFFont;
  color: PdfColor;
  text: string;
  x: number;
  y: number;
  size?: number;
  bold?: boolean;
  maxWidth?: number;
  ellipsis?: string;
};

type DrawCenteredTextOptions = Omit<DrawTextOptions, 'text' | 'x' | 'maxWidth' | 'ellipsis'> & {
  text: string;
  x: number;
  width: number;
};

type PdfReportColumn = {
  label: string;
  xOffset: number;
  headerSize?: number;
};

type PdfReportCell = {
  text: string;
  xOffset: number;
  size?: number;
};

type PdfReportOptions<T> = {
  title: string;
  totalText: string;
  items: T[];
  margin: number;
  rowHeight: number;
  columns: PdfReportColumn[];
  rowCells: (item: T) => PdfReportCell[];
};

type PassportTypeFlags = {
  esCorriente: boolean;
  esServicio: boolean;
  esDiplomatico: boolean;
  esMarino: boolean;
  esOficial: boolean;
};

type ActaExtranjeriaTemplateData = {
  organismo: string;
  clave: string;
  numeroActa: string;
  esSalida: boolean;
  esOficial: boolean;
  esMarino: boolean;
  esCorriente: boolean;
  nombreCompleto: string;
  ciudadania: string;
  dia: string;
  mes: string;
  ano: string;
  paisDestino?: string;
  funcion?: string;
};

type BuildActaTemplateDataOptions = {
  organismo: string;
  clave: string;
  numeroActa: string;
  esSalida: boolean;
  tipoPasaporte?: string | null;
  nombre?: string | null;
  apellidos?: string | null;
  fechaActa: Date;
  paisDestino?: string;
  funcion?: string | null;
};

@Injectable()
export class PdfService {
  constructor(
    private prisma: PrismaService,
    private pdfGenerator: PdfGeneratorService,
  ) {}

  private resolveIceLogoPath(): string | null {
    const candidates = [
      path.resolve(process.cwd(), '../web/public/favicon.ico'),
      path.resolve(process.cwd(), '../../apps/web/public/favicon.ico'),
      path.resolve(process.cwd(), 'web/public/favicon.ico'),
      path.resolve(process.cwd(), 'apps/web/public/favicon.ico'),
    ];

    return candidates.find((candidate) => fs.existsSync(candidate)) || null;
  }

  private async loadIceLogo(pdfDoc: PDFDocument): Promise<PDFImage | null> {
    const logoPath = this.resolveIceLogoPath();
    if (!logoPath) return null;

    try {
      const buffer = fs.readFileSync(logoPath);
      return await pdfDoc.embedPng(buffer);
    } catch {
      return null;
    }
  }

  private drawIceLogo(
    page: PDFPage,
    logo: PDFImage | null,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    if (!logo) return;

    page.drawImage(logo, { x, y, width, height });
  }

  private drawIceHeader(
    page: PDFPage,
    logo: PDFImage | null,
    fontBold: PDFFont,
    margin: number,
    topY: number,
    contentWidth: number,
    compact = false,
  ) {
    const logoWidth = compact ? 44 : 52;
    const logoHeight = compact ? 42 : 50;
    this.drawIceLogo(page, logo, margin + 36, topY - logoHeight + 2, logoWidth, logoHeight);
    this.drawCenteredPdfText({
      page,
      font: fontBold,
      fontBold,
      color: rgb(0, 0, 0),
      text: 'ASISTENCIA TÉCNICA Y TRAMITACIÓN',
      x: margin + 118,
      y: topY - 16,
      width: contentWidth - 150,
      size: compact ? 11 : 12,
      bold: true,
    });
    this.drawCenteredPdfText({
      page,
      font: fontBold,
      fontBold,
      color: rgb(0, 0, 0),
      text: 'CALLE 24 No. 2402, entre 1ra y 3ra. Miramar, Playa, La Habana',
      x: margin + 118,
      y: topY - 38,
      width: contentWidth - 150,
      size: compact ? 6.5 : 7,
      bold: true,
    });
    this.drawCenteredPdfText({
      page,
      font: fontBold,
      fontBold,
      color: rgb(0, 0, 0),
      text: 'Teléfono: 7 2022273, e-mail: mlozada@ice.gemined.cu',
      x: margin + 118,
      y: topY - 51,
      width: contentWidth - 150,
      size: compact ? 6.5 : 7,
      bold: true,
    });
  }

  private resolvePassportTypeFlags(tipoPasaporte?: string | null): PassportTypeFlags {
    const normalized = (tipoPasaporte || '').trim().toUpperCase();
    const esOficial = normalized === 'OFICIAL' || normalized === 'O';
    const esMarino = normalized === 'MARINO' || normalized === 'M';
    const esCorriente = normalized === 'CORRIENTE' || normalized === 'P';
    const esServicio = normalized === 'SERVICIO' || normalized === 'S';
    const esDiplomatico = normalized === 'DIPLOMÁTICO' || normalized === 'DIPLOMATICO' || normalized === 'D';

    return {
      esCorriente: esCorriente || (!!normalized && !esOficial && !esMarino && !esServicio && !esDiplomatico),
      esServicio,
      esDiplomatico,
      esMarino,
      esOficial,
    };
  }

  private isPassportTypeChecked(label: string, flags: PassportTypeFlags) {
    const checks: Record<string, boolean> = {
      Corriente: flags.esCorriente,
      Servicio: flags.esServicio,
      Diplomático: flags.esDiplomatico,
      Marino: flags.esMarino,
      Oficial: flags.esOficial,
    };

    return checks[label] ?? false;
  }

  private buildActaExtranjeriaTemplateData({
    organismo,
    clave,
    numeroActa,
    esSalida,
    tipoPasaporte,
    nombre,
    apellidos,
    fechaActa,
    paisDestino = '',
    funcion = '',
  }: BuildActaTemplateDataOptions): ActaExtranjeriaTemplateData {
    const { esOficial, esMarino, esCorriente } = this.resolvePassportTypeFlags(tipoPasaporte);

    return {
      organismo,
      clave,
      numeroActa,
      esSalida,
      esOficial,
      esMarino,
      esCorriente,
      nombreCompleto: `${apellidos || ''}, ${nombre || ''}`.toUpperCase().trim(),
      ciudadania: 'CUBA',
      dia: String(fechaActa.getDate()).padStart(2, '0'),
      mes: String(fechaActa.getMonth() + 1).padStart(2, '0'),
      ano: String(fechaActa.getFullYear()),
      paisDestino,
      funcion: funcion?.toUpperCase() || '',
    };
  }

  private cleanPdfValue(value?: string | number | null, fallback = '', uppercase = false) {
    const cleaned = value === undefined || value === null || value === '' ? fallback : String(value);
    return uppercase ? cleaned.toUpperCase() : cleaned;
  }

  private formatPdfDate(value?: Date | null, fallback = '') {
    return value ? value.toLocaleDateString('es-CU') : fallback;
  }

  private fitPdfText(text: string, font: PDFFont, maxWidth: number, size = 8, ellipsis = '…') {
    let value = text || '';
    while (value.length > 0 && font.widthOfTextAtSize(value, size) > maxWidth) {
      value = value.slice(0, -1);
    }
    return value.length < text.length && value.length > 1 ? `${value.slice(0, -1)}${ellipsis}` : value;
  }

  private drawPdfText({
    page,
    font,
    fontBold,
    color,
    text,
    x,
    y,
    size = 8,
    bold = false,
    maxWidth,
    ellipsis,
  }: DrawTextOptions) {
    const textFont = bold ? fontBold : font;
    page.drawText(maxWidth ? this.fitPdfText(text, textFont, maxWidth, size, ellipsis) : text, {
      x,
      y,
      size,
      font: textFont,
      color,
    });
  }

  private drawCenteredPdfText({
    page,
    font,
    fontBold,
    color,
    text,
    x,
    y,
    width,
    size = 8,
    bold = false,
  }: DrawCenteredTextOptions) {
    const textFont = bold ? fontBold : font;
    const textWidth = textFont.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: x + (width - textWidth) / 2,
      y,
      size,
      font: textFont,
      color,
    });
  }

  private wrapPdfText(text: string, font: PDFFont, maxWidth: number, size = 8) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = word;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  private drawPdfBlankLine(page: PDFPage, x: number, y: number, width: number, color: PdfColor) {
    page.drawLine({
      start: { x, y },
      end: { x: x + width, y },
      thickness: 0.8,
      color,
    });
  }

  private async generatePdfTableReport<T>({
    title,
    totalText,
    items,
    margin,
    rowHeight,
    columns,
    rowCells,
  }: PdfReportOptions<T>): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let y = height - 50;

    page.drawText(title, {
      x: margin,
      y,
      size: 16,
      font: helveticaBold,
    });

    y -= 25;
    page.drawText(`Fecha: ${new Date().toLocaleDateString('es-CU')}`, {
      x: margin,
      y,
      size: 10,
      font: helveticaFont,
    });

    y -= 20;
    page.drawText(totalText, {
      x: margin,
      y,
      size: 10,
      font: helveticaFont,
    });

    y -= 40;

    const drawTableHeader = () => {
      for (const column of columns) {
        page.drawText(column.label, {
          x: margin + column.xOffset,
          y,
          size: column.headerSize ?? 8,
          font: helveticaBold,
        });
      }

      y -= 15;
      page.drawLine({
        start: { x: margin, y },
        end: { x: width - margin, y },
        thickness: 1,
        color: rgb(0.8, 0.8, 0.8),
      });
      y -= 10;
    };

    drawTableHeader();

    for (const item of items) {
      if (y < 100) {
        page = pdfDoc.addPage([595.28, 841.89]);
        y = height - 50;
        drawTableHeader();
      }

      for (const cell of rowCells(item)) {
        page.drawText(cell.text, {
          x: margin + cell.xOffset,
          y,
          size: cell.size ?? 7,
          font: helveticaFont,
        });
      }

      y -= rowHeight;
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // SOLICITUD DE PASAPORTE
  // ============================================
  async generarSolicitudPasaporte(dto: GenerarSolicitudDto): Promise<Buffer> {
    const { pasaporteId, firmante = 'Director General', cargoFirmante = 'Director' } = dto;

    const pasaporte = await this.prisma.pasaporte.findUnique({
      where: { id: pasaporteId },
      include: {
        profesor: {
          include: {
            provincia: true,
            municipio: true,
            paisNacimiento: true,
            cargo: true,
            especialidad: true,
          },
        },
      },
    });

    if (!pasaporte) {
      throw new Error('Pasaporte no encontrado');
    }

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const margin = 42;
    const contentWidth = width - margin * 2;
    const profesor = pasaporte.profesor;
    const nombreCompleto = `${profesor.nombre || ''} ${profesor.apellidos || ''}`.trim();
    const passportTypeFlags = this.resolvePassportTypeFlags(pasaporte.tipo);

    const drawBox = (x: number, y: number, w: number, h: number) =>
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor: rgb(0, 0, 0),
      });

    const drawLabel = (label: string, x: number, y: number, size = 7) =>
      page.drawText(label, {
        x,
        y,
        size,
        font: fontBold,
        color: rgb(0.25, 0.25, 0.25),
      });

    const drawValue = (value: string | null | undefined, x: number, y: number, size = 9, maxWidth?: number) =>
      this.drawPdfText({
        page,
        font,
        fontBold,
        color: rgb(0, 0, 0),
        text: value || '',
        x,
        y,
        size,
        maxWidth,
        ellipsis: '...',
      });

    const drawLineField = (label: string, value: string | null | undefined, x: number, y: number, w: number) => {
      const labelText = `${label}: `;
      const labelWidth = font.widthOfTextAtSize(labelText, 8);
      page.drawText(labelText, { x, y: y + 3, size: 8, font });
      page.drawLine({
        start: { x: x + labelWidth, y },
        end: { x: x + w, y },
        thickness: 0.7,
        color: rgb(0, 0, 0),
      });
      drawValue((value || '').toUpperCase(), x + labelWidth + 3, y + 3, 8, w - labelWidth - 6);
    };

    const drawCheckbox = (label: string, x: number, y: number, checked: boolean) => {
      drawBox(x, y, 12, 12);
      if (checked) {
        page.drawText('X', { x: x + 2.2, y: y + 2.2, size: 8, font: fontBold });
      }
      page.drawText(label, { x: x + 18, y: y + 1.5, size: 10, font });
    };

    const formLeft = margin - 4;
    const formBottom = 34;
    const formHeight = height - 70;
    drawBox(formLeft, formBottom, contentWidth + 8, formHeight);

    page.drawText('República de Cuba', { x: margin + 10, y: height - 84, size: 11, font });
    page.drawText('Ministerio del Interior', { x: margin + 10, y: height - 102, size: 11, font });
    page.drawText('Dirección de Inmigración y Extranjería', { x: margin + 10, y: height - 120, size: 11, font });

    const title = 'SOLICITUD DE PASAPORTE';
    const titleWidth = font.widthOfTextAtSize(title, 18);
    page.drawText(title, { x: (width - titleWidth) / 2, y: height - 254, size: 18, font });

    drawCheckbox('Confección', margin + 72, height - 306, true);
    drawCheckbox('Prórroga', margin + 232, height - 306, false);

    drawLineField('Nombre y apellidos', nombreCompleto, margin + 38, height - 360, contentWidth - 200);
    drawLineField('CI', profesor.ci, margin + 38, height - 382, 165);
    drawLineField('Pasaporte', pasaporte.numero || pasaporte.tipo || '', margin + 232, height - 382, 160);
    drawLineField('Trámite', passportTypeFlags.esCorriente ? 'CORRIENTE' : pasaporte.tipo || '', margin + 38, height - 404, 354);

    const signatureX = margin + 34;
    const signatureY = 150;
    drawBox(signatureX, signatureY, 165, 86);
    drawLabel('Firma del Solicitante', signatureX + 36, signatureY - 20, 10);
    drawLabel('(dentro del rectángulo)', signatureX + 30, signatureY - 36, 10);

    const photoX = width - margin - 114;
    const photoY = 150;
    drawBox(photoX, photoY, 92, 132);
    page.drawText('FOTO', { x: photoX + 33, y: photoY + 59, size: 15, font });

    page.drawText(firmante, { x: margin + 38, y: 86, size: 8, font });
    page.drawText(cargoFirmante, { x: margin + 38, y: 74, size: 7, font });

    const formularioX22 = await this.generarFormularioSolicitudPasaporteX22(pasaporteId);
    const x22Doc = await PDFDocument.load(formularioX22);
    const x22Pages = await pdfDoc.copyPages(x22Doc, x22Doc.getPageIndices());
    x22Pages.forEach((x22Page) => pdfDoc.addPage(x22Page));

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // ACTA DE EXTRANJERÍA DESDE MODELO ACTA
  // Usa Puppeteer + HTML Template (formato oficial MININT)
  // ============================================
  async generarActaExtranjeriaPdf(actaId: string): Promise<Buffer> {
    const acta = await this.prisma.actaExtranjeria.findUnique({
      where: { id: actaId },
      include: {
        profesor: {
          include: {
            provincia: true,
            municipio: true,
            pasaportes: {
              where: { activo: true },
              take: 1,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
        paisDestino: true,
      },
    });

    if (!acta) {
      throw new Error('Acta de extranjería no encontrada');
    }

    const { profesor, paisDestino } = acta;

    const pasaporteActivo = profesor.pasaportes?.[0];

    const data = this.buildActaExtranjeriaTemplateData({
      organismo: acta.organismo || 'DEMO ORG',
      clave: acta.clave || '',
      numeroActa: `${acta.numeroActa}/${acta.ano}`,
      esSalida: acta.esSalida,
      tipoPasaporte: pasaporteActivo?.tipo,
      nombre: profesor.nombre,
      apellidos: profesor.apellidos,
      fechaActa: new Date(acta.fechaActa),
      paisDestino: paisDestino?.nombreEs || '',
      funcion: acta.funcion,
    });

    return this.pdfGenerator.generarActaExtranjeria(data);
  }

  // ============================================
  // ACTA DE EXTRANJERÍA (legacy - desde contrato)
  // ============================================
  async generarActaExtranjeria(contratoId: string): Promise<Buffer> {
    const contrato = await this.prisma.contrato.findUnique({
      where: { id: contratoId },
      include: {
        profesor: {
          include: {
            provincia: true,
            municipio: true,
          },
        },
        pais: true,
      },
    });

    if (!contrato) {
      throw new Error('Contrato no encontrado');
    }

    const { profesor, pais } = contrato;
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let y = height - 50;
    const margin = 50;

    // Header
    page.drawText('ACTA DE EXTRANJERÍA', {
      x: margin,
      y,
      size: 18,
      font: helveticaBold,
    });

    y -= 40;
    page.drawText(`La Habana, ${new Date().toLocaleDateString('es-CU')}`, {
      x: width - 200,
      y,
      size: 10,
      font: helveticaFont,
    });

    y -= 50;

    // ACTA
    page.drawText('ACTA', {
      x: margin,
      y,
      size: 14,
      font: helveticaBold,
    });

    y -= 30;

    const actaTexto = `Por medio de la presente se certifica que el(la) ciudadano(a) ${profesor.nombre} ${profesor.apellidos}, 
con Carnet de Identidad No. ${profesor.ci}, ha sido seleccionado(a) para cumplir misión de 
cooperación internacional en calidad de ${contrato.funcion}, en ${pais.nombreEs}, 
durante el período comprendido desde el ${contrato.fechaInicio.toLocaleDateString('es-CU')} 
hasta el ${contrato.fechaFin.toLocaleDateString('es-CU')}.

El presente documento se expide a solicitud del interesado(a) para los trámites de 
extranjería que sean necesarios.`;

    const lines = actaTexto.split('\n');
    for (const line of lines) {
      page.drawText(line.trim(), {
        x: margin,
        y,
        size: 11,
        font: helveticaFont,
        maxWidth: width - margin * 2,
      });
      y -= 20;
    }

    y -= 40;

    // DATOS DEL PROFESOR
    page.drawText('DATOS DEL PROFESOR:', {
      x: margin,
      y,
      size: 12,
      font: helveticaBold,
    });

    y -= 25;

    const drawField = (label: string, value: string) => {
      page.drawText(`${label}:`, {
        x: margin,
        y,
        size: 10,
        font: helveticaBold,
      });
      page.drawText(value || '', {
        x: margin + 180,
        y,
        size: 10,
        font: helveticaFont,
      });
      y -= 18;
    };

    drawField('Nombre completo', `${profesor.nombre} ${profesor.apellidos}`);
    drawField('CI', profesor.ci);
    drawField('Edad', `${profesor.edad} años`);
    drawField('Sexo', profesor.sexo || '');
    drawField('Estado Civil', (profesor.estadoCivil || '').replace('_', ' '));
    drawField('Dirección', profesor.direccion || '');
    drawField('Teléfono', profesor.telefonoMovil || profesor.telefonoFijo || '');
    drawField('Email', profesor.email || '');

    y -= 40;

    // FIRMAS
    page.drawText('FIRMAS:', {
      x: margin,
      y,
      size: 12,
      font: helveticaBold,
    });

    y -= 50;

    // Firma del profesor
    page.drawLine({
      start: { x: margin, y },
      end: { x: margin + 200, y },
      thickness: 1,
      color: rgb(0, 0, 0),
    });
    page.drawText(`${profesor.nombre} ${profesor.apellidos}`, {
      x: margin,
      y: y - 15,
      size: 10,
      font: helveticaFont,
    });
    page.drawText('Profesor', {
      x: margin,
      y: y - 30,
      size: 9,
      font: helveticaFont,
      color: rgb(0.4, 0.4, 0.4),
    });

    // Firma del director
    page.drawLine({
      start: { x: margin + 250, y },
      end: { x: margin + 450, y },
      thickness: 1,
      color: rgb(0, 0, 0),
    });
    page.drawText('Director General', {
      x: margin + 250,
      y: y - 15,
      size: 10,
      font: helveticaFont,
    });
    page.drawText('Firma y Sello', {
      x: margin + 250,
      y: y - 30,
      size: 9,
      font: helveticaFont,
      color: rgb(0.4, 0.4, 0.4),
    });

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // FICHA / PRINCIPALES DATOS DEL ESPECIALISTA
  // ============================================
  async generarFichaProfesor(profesorId: string): Promise<Buffer> {
    const profesor = await this.prisma.profesor.findUnique({
      where: { id: profesorId },
      include: {
        provincia: true,
        municipio: true,
        cargo: true,
        especialidad: true,
        categoriaDocente: true,
        pasaportes: {
          where: { activo: true },
          orderBy: { fechaVencimiento: 'desc' },
        },
        contratos: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { pais: true },
        },
      },
    });

    if (!profesor) {
      throw new Error('Profesor no encontrado');
    }

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const iceLogo = await this.loadIceLogo(pdfDoc);

    const margin = 42;
    const contentWidth = width - margin * 2;
    const lineColor = rgb(0, 0, 0);
    const mutedColor = rgb(0.25, 0.25, 0.25);
    const contrato = profesor.contratos[0];
    const pasaporteActivo = profesor.pasaportes[0];
    const nombreCompleto = `${profesor.nombre || ''} ${profesor.apellidos || ''}`.trim().toUpperCase();

    const clean = (value?: string | number | null) => this.cleanPdfValue(value, '', true);
    const formatDate = (value?: Date | null) => this.formatPdfDate(value);

    const drawText = (text: string, x: number, y: number, size = 8, bold = false, maxWidth?: number) => {
      this.drawPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        size,
        bold,
        maxWidth,
      });
    };

    const drawCentered = (text: string, x: number, y: number, w: number, size = 8, bold = false) => {
      this.drawCenteredPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        width: w,
        size,
        bold,
      });
    };

    const drawLineField = (
      label: string,
      value: string,
      x: number,
      y: number,
      w: number,
      labelSize = 7,
      valueSize = 8,
    ) => {
      const labelText = `${label} `;
      const labelWidth = fontBold.widthOfTextAtSize(labelText, labelSize);
      drawText(labelText, x, y + 2, labelSize, true);
      page.drawLine({
        start: { x: x + labelWidth, y },
        end: { x: x + w, y },
        thickness: 0.7,
        color: mutedColor,
      });
      drawText(clean(value), x + labelWidth + 3, y + 2, valueSize, false, w - labelWidth - 6);
    };

    const drawSignatureLine = (x: number, y: number, w: number, label: string) => {
      page.drawLine({
        start: { x, y },
        end: { x: x + w, y },
        thickness: 0.8,
        color: lineColor,
      });
      drawCentered(label, x, y - 13, w, 7);
    };

    const left = margin + 10;
    const right = width - margin - 10;
    const bodyTop = height - 98;

    page.drawRectangle({
      x: margin,
      y: 30,
      width: contentWidth,
      height: height - 60,
      borderWidth: 0.8,
      borderColor: lineColor,
    });
    this.drawIceLogo(page, iceLogo, left + 10, height - 90, 38, 36);

    drawCentered('FICHA', margin + 190, height - 72, contentWidth - 220, 11, true);
    drawCentered('PRINCIPALES DATOS DEL ESPECIALISTA', margin + 190, height - 88, contentWidth - 220, 8, true);

    let y = bodyTop - 28;
    drawLineField('NOMBRES Y APELLIDOS', nombreCompleto, left, y, right - left);
    y -= 16;
    drawLineField('NÚMERO DE CARNÉ', profesor.ci, left, y, 155);
    drawLineField('EDAD', profesor.edad?.toString() || '', left + 170, y, 66);
    drawLineField('SEXO', profesor.sexo || '', left + 246, y, 78);
    drawLineField('PIEL', profesor.colorPiel || '', left + 334, y, right - (left + 334));
    y -= 16;
    drawLineField('ESTADO CIVIL', (profesor.estadoCivil || '').replace(/_/g, ' '), left, y, 155);
    drawLineField('NOMBRE DEL CONYUGE', profesor.conyuge || '', left + 170, y, right - (left + 170));
    y -= 16;
    drawLineField('TELÉFONO PARTICULAR FAMILIAR', profesor.familiarAvisoTelefono || '', left, y, 300);
    y -= 16;
    drawLineField('DIRECCIÓN PARTICULAR', profesor.direccion || '', left, y, 365);
    y -= 16;
    drawLineField('REPARTO', profesor.localidad || '', left, y, 185);
    y -= 16;
    drawLineField('MUNICIPIO', profesor.municipio?.nombre || '', left, y, 185);
    drawLineField('PROVINCIA', profesor.provincia?.nombre || '', left + 205, y, 150);
    y -= 16;
    drawLineField('NOMBRE DEL PADRE', profesor.nombrePadre || '', left, y, 235);
    drawLineField('NOMBRE DE LA MADRE', profesor.nombreMadre || '', left + 250, y, right - (left + 250));
    y -= 16;
    drawLineField('NOMBRE DEL FAMILIAR A QUIEN AVISAR', profesor.familiarAvisoNombre || '', left, y, right - left);
    y -= 16;
    drawLineField('NO. HIJOS', profesor.cantidadHijos?.toString() || '', left, y, 110);
    y -= 16;
    drawLineField('NOMBRE DE SU CENTRO DE TRABAJO', contrato?.centroTrabajo || '', left, y, right - left);
    y -= 16;
    drawLineField('DIRECCIÓN', contrato?.direccionTrabajo || '', left, y, right - left);
    y -= 16;
    drawLineField('TELÉFONO TRABAJO', '', left, y, 210);
    drawLineField(
      'CARGO A SALIR',
      contrato?.funcion || profesor.cargo?.nombre || '',
      left + 228,
      y,
      right - (left + 228),
    );
    y -= 16;
    drawLineField('ESPECIALIDAD DE GRADUADO', profesor.especialidad?.nombre || '', left, y, right - left);
    y -= 16;
    drawLineField('CUADRO', '', left, y, 86);
    drawLineField('DOCTOR', '', left + 105, y, 92);
    drawLineField('MÁSTER', '', left + 218, y, 92);
    y -= 16;
    drawLineField('TITULAR', profesor.categoriaDocente?.nombre === 'TITULAR' ? 'X' : '', left, y, 82);
    drawLineField('AUXILIAR', profesor.categoriaDocente?.nombre === 'AUXILIAR' ? 'X' : '', left + 105, y, 92);
    drawLineField('ASISTENTE', profesor.categoriaDocente?.nombre === 'ASISTENTE' ? 'X' : '', left + 218, y, 100);
    y -= 16;
    const salario = contrato?.salarioMensual ? `${contrato.salarioMensual} ${contrato.moneda || ''}`.trim() : '';
    drawLineField('SALARIO QUE RECIBE', salario, left, y, 175);
    drawLineField('PCC', profesor.militanciaPCC ? 'X' : '', left + 205, y, 65);
    drawLineField('UJC', profesor.militanciaUJC ? 'X' : '', left + 290, y, 65);
    y -= 16;
    drawLineField('IDIOMA EXTRANJERO QUE DOMINA', profesor.nivelIngles || '', left, y, 330);
    y -= 16;
    drawLineField('ÚLTIMO PAÍS VISITADO', '', left, y, 255);
    drawLineField('EL AÑO', '', left + 285, y, 120);
    y -= 16;
    drawLineField('PAÍS QUE VIAJA', contrato?.pais?.nombreEs || '', left, y, 250);
    y -= 16;
    drawLineField('FECHA DE SALIDA', formatDate(contrato?.fechaInicio), left, y, 230);
    drawLineField('FECHA DE SALIDA', formatDate(contrato?.fechaFin), left + 270, y, right - (left + 270));

    drawSignatureLine(right - 180, 90, 165, 'FIRMA DEL ESPECIALISTA');

    const passportNote = pasaporteActivo
      ? `PASAPORTE ACTIVO: ${clean(pasaporteActivo.numero)} / ${clean(pasaporteActivo.tipo)} / VENCE ${formatDate(pasaporteActivo.fechaVencimiento)}`
      : 'PASAPORTE ACTIVO: —';
    drawText(passportNote, left, 46, 6.5, false, right - left - 190);

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // CIERRE DE CONTRATO
  // ============================================
  async generarCierreContrato(contratoId: string): Promise<Buffer> {
    const contrato = await this.prisma.contrato.findUnique({
      where: { id: contratoId },
      include: {
        profesor: {
          include: {
            provincia: true,
          },
        },
        pais: true,
      },
    });

    if (!contrato) {
      throw new Error('Contrato no encontrado');
    }

    const { profesor, pais } = contrato;
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const iceLogo = await this.loadIceLogo(pdfDoc);

    const margin = 42;
    const contentWidth = width - margin * 2;
    const lineColor = rgb(0, 0, 0);
    const mutedColor = rgb(0.25, 0.25, 0.25);
    const fullName = `${profesor.nombre || ''} ${profesor.apellidos || ''}`.trim().toUpperCase();

    const clean = (value?: string | number | null) => this.cleanPdfValue(value, '', true);
    const formatDate = (value?: Date | null) => this.formatPdfDate(value);

    const drawText = (text: string, x: number, y: number, size = 8, bold = false, maxWidth?: number) => {
      this.drawPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        size,
        bold,
        maxWidth,
      });
    };
    const drawCentered = (text: string, x: number, y: number, w: number, size = 8, bold = false) => {
      this.drawCenteredPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        width: w,
        size,
        bold,
      });
    };
    const drawLineField = (label: string, value: string, x: number, y: number, w: number) => {
      const labelText = `${label}: `;
      const labelWidth = fontBold.widthOfTextAtSize(labelText, 7.5);
      drawText(labelText, x, y + 3, 7.5, true);
      page.drawLine({
        start: { x: x + labelWidth, y },
        end: { x: x + w, y },
        thickness: 0.8,
        color: mutedColor,
      });
      drawText(clean(value), x + labelWidth + 4, y + 3, 8, false, w - labelWidth - 8);
    };
    const drawBlankLine = (x: number, y: number, w: number) => {
      this.drawPdfBlankLine(page, x, y, w, mutedColor);
    };

    page.drawRectangle({
      x: margin,
      y: 30,
      width: contentWidth,
      height: height - 60,
      borderWidth: 0.8,
      borderColor: lineColor,
    });

    const left = margin + 42;
    const right = width - margin - 42;
    this.drawIceHeader(page, iceLogo, fontBold, margin, height - 46, contentWidth, true);

    drawCentered('CIERRE DE CONTRATO', margin, height - 142, contentWidth, 15, true);

    let y = height - 184;
    drawLineField('COOPERANTE', fullName, left, y, 260);
    drawLineField('PROVINCIA', profesor.provincia?.nombre || '', left + 313, y, right - (left + 313));

    y -= 35;
    drawLineField('CENTRO DE TRABAJO', contrato.centroTrabajo || '', left, y, 145);
    drawLineField('DPE', '', left + 180, y, 70);
    drawLineField('OTROS', '', left + 313, y, right - (left + 313));

    y -= 35;
    drawLineField('PAÍS QUE VIAJÓ', pais.nombreEs || pais.nombre || '', left, y, 260);

    y -= 35;
    drawLineField('FECHA DE SALIDA', formatDate(contrato.fechaInicio), left, y, 170);
    drawLineField(
      'FECHA REGRESÓ',
      formatDate(contrato.fechaCierre || contrato.fechaFin),
      left + 260,
      y,
      right - (left + 260),
    );

    y -= 35;
    drawLineField('CAUSA', contrato.motivoCierre || '', left, y, right - left);
    drawBlankLine(left + 50, y - 24, right - left - 50);

    const issuedAt = contrato.fechaCierre || new Date();
    const day = issuedAt.getDate().toString().padStart(2, '0');
    const month = issuedAt.toLocaleDateString('es-CU', { month: 'long' }).toUpperCase();
    const year = issuedAt.getFullYear().toString().slice(-2);

    y -= 82;
    drawText('DADO EN LA HABANA A LOS:', left, y + 3, 7.5, true);
    drawBlankLine(left + 126, y, 42);
    drawText(day, left + 139, y + 3, 8);
    drawText('DÍAS DEL MES DE', left + 175, y + 3, 7.5, true);
    drawBlankLine(left + 256, y, 84);
    drawText(month, left + 260, y + 3, 8, false, 76);
    drawText('DE 20', left + 344, y + 3, 7.5, true);
    drawBlankLine(left + 370, y, 28);
    drawText(year, left + 377, y + 3, 8);

    y -= 58;
    drawCentered('POR LA EMPRESA', left + 70, y + 20, 120, 8, true);
    drawCentered('COOPERANTE', right - 190, y + 20, 120, 8, true);
    drawBlankLine(left + 80, y, 110);
    drawBlankLine(right - 180, y, 110);

    drawCentered(
      'UNA COPIA PARA EL EXPEDIENTE DEL COOPERANTE QUE ENTREGARÁ EN LA DRI',
      margin,
      57,
      contentWidth,
      7,
      true,
    );
    drawCentered('DE SU PROVINCIA Y OTRA EN LOS ARCHIVOS DE LA EMPRESA', margin, 46, contentWidth, 7, true);

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // SUPLEMENTO DE PRÓRROGA
  // ============================================
  async generarSuplementoProrroga(prorrogaId: string): Promise<Buffer> {
    const prorroga = await this.prisma.prorroga.findUnique({
      where: { id: prorrogaId },
      include: {
        contrato: {
          include: {
            profesor: true,
            pais: true,
          },
        },
      },
    });

    if (!prorroga) {
      throw new Error('Prórroga no encontrada');
    }

    const { contrato } = prorroga;
    const { profesor, pais } = contrato;
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const iceLogo = await this.loadIceLogo(pdfDoc);

    const margin = 42;
    const contentWidth = width - margin * 2;
    const lineColor = rgb(0, 0, 0);
    const mutedColor = rgb(0.25, 0.25, 0.25);
    const blank = '____';
    const fullName = `${profesor.nombre || ''} ${profesor.apellidos || ''}`.trim();

    const clean = (value?: string | number | null) => this.cleanPdfValue(value, blank);
    const cleanUpper = (value?: string | number | null) => clean(value).toUpperCase();
    const formatDate = (value?: Date | null) => this.formatPdfDate(value, blank);
    const dateParts = (value?: Date | null) => {
      if (!value) {
        return { day: blank, month: blank, year: blank };
      }

      return {
        day: value.getDate().toString().padStart(2, '0'),
        month: value.toLocaleDateString('es-CU', { month: 'long' }).toUpperCase(),
        year: value.getFullYear().toString().slice(-2),
      };
    };
    const wrapText = (text: string, maxWidth: number, size = 8, bold = false) => {
      const textFont = bold ? fontBold : font;
      return this.wrapPdfText(text, textFont, maxWidth, size);
    };
    const drawText = (text: string, x: number, y: number, size = 8, bold = false, maxWidth?: number) => {
      this.drawPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        size,
        bold,
        maxWidth,
        ellipsis: '...',
      });
    };
    const drawCentered = (text: string, x: number, y: number, w: number, size = 8, bold = false) => {
      this.drawCenteredPdfText({
        page,
        font,
        fontBold,
        color: lineColor,
        text,
        x,
        y,
        width: w,
        size,
        bold,
      });
    };
    const drawParagraph = (text: string, x: number, y: number, w: number, size = 8.2, leading = 12) => {
      let currentY = y;
      for (const line of wrapText(text, w, size)) {
        drawText(line, x, currentY, size);
        currentY -= leading;
      }
      return currentY;
    };
    const drawBlankLine = (x: number, y: number, w: number) => {
      this.drawPdfBlankLine(page, x, y, w, mutedColor);
    };

    page.drawRectangle({
      x: margin,
      y: 30,
      width: contentWidth,
      height: height - 60,
      borderWidth: 0.8,
      borderColor: lineColor,
    });

    const left = margin + 14;
    const right = width - margin - 14;
    const contractNumber = `${clean(contrato.numeroConsecutivo)}/${clean(contrato.ano)}`;
    const supplementNumber = `${clean(prorroga.numeroProrroga)}/${new Date().getFullYear().toString().slice(-2)}`;

    drawCentered('SUPLEMENTO DE PRÓRROGA', margin, height - 60, contentWidth, 12, true);
    drawText(`No. ${supplementNumber}`, right - 92, height - 81, 7.5, true);
    drawCentered(
      'AL CONTRATO PARA LA PRESTACIÓN DE SERVICIOS PROFESIONALES',
      margin,
      height - 102,
      contentWidth,
      8,
      true,
    );
    drawCentered(`No. ${contractNumber}`, margin, height - 120, contentWidth, 8, true);

    let y = height - 155;
    y = drawParagraph(
      `DE UNA PARTE: La Empresa de Intercambio Científico Educacional, en forma abreviada, la Empresa, de nacionalidad cubana, con domicilio legal en Calle 24 No. 116 entre Avenida 1ra y Avenida 3ra, reparto Miramar, municipio Playa, provincia La Habana, Cuba; con código REUP No. 221.0.14291, teléfono 7202-2273, representada en este acto por ${blank}, Director General, Jefe del Grupo de Asistencia Técnica y Trámites para la Cooperación, a los efectos del presente Contrato, se denominará la Empresa.`,
      left,
      y,
      right - left,
    );

    y -= 15;
    y = drawParagraph(
      `Y DE LA OTRA PARTE: ${cleanUpper(fullName)}, ciudadano(a) cubano(a), mayor de edad, estado civil ${cleanUpper((profesor.estadoCivil || '').replace(/_/g, ' '))}, con número de carné de identidad ${clean(profesor.ci)}, quien en lo adelante se denominará EL COOPERANTE.`,
      left,
      y,
      right - left,
    );

    y -= 15;
    y = drawParagraph(
      `Ambas partes reconociéndose la capacidad legal con que acuden a este acto, de común acuerdo, suscriben el presente SUPLEMENTO a los fines de prorrogar la vigencia del Contrato para la prestación de servicios profesionales No. ${contractNumber} suscrito en fecha ${formatDate(contrato.fechaFirma || contrato.fechaInicio)}.`,
      left,
      y,
      right - left,
    );

    y -= 14;
    y = drawParagraph(
      `El contrato inicial comprende desde ${formatDate(contrato.fechaInicio)} hasta ${formatDate(contrato.fechaFin)}, para cumplir misión de cooperación internacional en ${cleanUpper(pais.nombreEs || pais.nombre)} como ${cleanUpper(contrato.funcion)} en ${cleanUpper(contrato.centroTrabajo)}.`,
      left,
      y,
      right - left,
    );

    y -= 14;
    y = drawParagraph(
      `La presente prórroga No. ${clean(prorroga.numeroProrroga)} comprende el período desde ${formatDate(prorroga.fechaDesde)} hasta ${formatDate(prorroga.fechaHasta)}. Motivo: ${clean(prorroga.motivo)}.`,
      left,
      y,
      right - left,
    );

    y -= 14;
    y = drawParagraph(
      `El contrato estará vigente hasta ${formatDate(prorroga.fechaHasta)}. Las demás cláusulas del contrato original mantienen su validez en cuanto no se opongan a lo pactado en este suplemento.`,
      left,
      y,
      right - left,
    );

    const issuedAt = new Date();
    const { day, month, year } = dateParts(issuedAt);
    y -= 32;
    drawText('Dado en La Habana a los', left, y + 3, 8);
    drawBlankLine(left + 96, y, 38);
    drawText(day, left + 108, y + 3, 8);
    drawText('días del mes de', left + 144, y + 3, 8);
    drawBlankLine(left + 205, y, 92);
    drawText(month, left + 210, y + 3, 8, false, 82);
    drawText('del 20', left + 307, y + 3, 8);
    drawBlankLine(left + 334, y, 32);
    drawText(year, left + 344, y + 3, 8);

    y -= 80;
    drawCentered('LA EMPRESA', left + 55, y + 19, 120, 8, true);
    drawCentered('EL COOPERANTE', right - 175, y + 19, 140, 8, true);
    drawBlankLine(left + 55, y, 135);
    drawBlankLine(right - 175, y, 140);
    drawCentered(cleanUpper(fullName), right - 175, y - 14, 140, 6.5);

    if (prorroga.observaciones) {
      drawText(
        `Observaciones: ${this.fitPdfText(prorroga.observaciones, font, right - left - 72, 6.5, '...')}`,
        left,
        46,
        6.5,
      );
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // FORMULARIO X-22 A - SOLICITUD DE PASAPORTE
  // Formato exacto según docs/1.png y docs/2.png
  // ============================================
  async generarFormularioSolicitudPasaporteX22(pasaporteId: string): Promise<Buffer> {
    const pasaporte = await this.prisma.pasaporte.findUnique({
      where: { id: pasaporteId },
      include: {
        profesor: {
          include: {
            provincia: true,
            municipio: true,
            paisNacimiento: true,
            cargo: true,
            especialidad: true,
          },
        },
      },
    });

    if (!pasaporte) {
      throw new Error('Pasaporte no encontrado');
    }

    const profesor = pasaporte.profesor;
    const passportTypeFlags = this.resolvePassportTypeFlags(pasaporte.tipo);
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Dimensiones A4
    const PAGE_WIDTH = 595.28;
    const PAGE_HEIGHT = 841.89;
    const MARGIN = 34;
    const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

    // Helper para calcular posición Y (de arriba hacia abajo)
    let currentY = PAGE_HEIGHT - 44;

    // ========== PÁGINA 1 ==========
    const page1 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

    // Función para dibujar caja con borde
    const drawBox = (x: number, y: number, w: number, h: number, page = page1) => {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor: rgb(0, 0, 0),
      });
    };

    // Función para dibujar texto centrado
    const drawTextCentered = (
      text: string,
      x: number,
      y: number,
      w: number,
      size: number,
      bold = false,
      page = page1,
    ) => {
      const f = bold ? fontBold : font;
      const textWidth = f.widthOfTextAtSize(text || '', size);
      const startX = x + (w - textWidth) / 2;
      // Ajustar Y para que el texto quede centrado verticalmente
      const startY = y + 3;
      page.drawText(text || '', { x: startX, y: startY, size, font: f });
    };

    // Función para dibujar texto a la izquierda
    const drawTextLeft = (text: string, x: number, y: number, size: number, bold = false, page = page1) => {
      const f = bold ? fontBold : font;
      page.drawText(text || '', { x, y: y + 3, size, font: f });
    };

    // Función para dibujar checkbox
    const drawCheckbox = (x: number, y: number, checked: boolean, page = page1) => {
      page.drawRectangle({
        x,
        y: y + 2,
        width: 8,
        height: 8,
        borderWidth: 1,
        borderColor: rgb(0, 0, 0),
      });
      if (checked) {
        page.drawText('X', { x: x + 1.5, y: y + 3, size: 7, font: fontBold });
      }
    };

    page1.drawRectangle({
      x: MARGIN - 4,
      y: 36,
      width: CONTENT_WIDTH + 8,
      height: PAGE_HEIGHT - 72,
      borderWidth: 0.8,
      borderColor: rgb(0, 0, 0),
    });

    // 1. FECHA DE SOLICITUD
    const dateBoxWidth = 128;
    drawBox(MARGIN + CONTENT_WIDTH - dateBoxWidth, currentY - 24, dateBoxWidth, 24);
    const fechaStr = new Date().toLocaleDateString('es-CU');
    drawTextLeft('Fecha de Solicitud', MARGIN + CONTENT_WIDTH - dateBoxWidth + 8, currentY - 10, 6, true);
    drawTextCentered(fechaStr, MARGIN + CONTENT_WIDTH - dateBoxWidth, currentY - 20, dateBoxWidth, 8);
    currentY -= 28;

    // 3. PRIMERA FILA: Apellidos y Nombres
    const col5 = CONTENT_WIDTH / 5;
    const apellidos = (profesor.apellidos || '').split(' ');
    const nombres = (profesor.nombre || '').split(' ');
    const fechaNac = profesor.fechaNacimiento ? new Date(profesor.fechaNacimiento).toLocaleDateString('es-CU') : '';

    const fila1Data = [
      { label: 'Primer Apellido', value: apellidos[0] || '' },
      { label: 'Segundo Apellido', value: apellidos[1] || '' },
      { label: 'Nombre', value: nombres[0] || '' },
      { label: 'Segundo Nombre', value: nombres[1] || '' },
      { label: 'Fecha Nacimiento', value: fechaNac },
    ];

    fila1Data.forEach((item, i) => {
      drawBox(MARGIN + i * col5, currentY - 28, col5, 28);
      drawTextLeft(item.label, MARGIN + i * col5 + 4, currentY - 9, 5.4, true);
      drawTextCentered((item.value || '').toUpperCase(), MARGIN + i * col5, currentY - 22, col5, 7);
    });
    currentY -= 28;

    // 4. SEGUNDA FILA: Sexo, Tipo Pasaporte, Tipo Solicitud
    const row2Height = 63;

    // Sexo (12%)
    const sexoW = CONTENT_WIDTH * 0.12;
    drawBox(MARGIN, currentY - row2Height, sexoW, row2Height);
    drawTextLeft('Sexo', MARGIN + 5, currentY - 10, 6, true);
    drawCheckbox(MARGIN + 9, currentY - 29, profesor.sexo === 'MASCULINO');
    drawTextLeft('Masculino', MARGIN + 22, currentY - 29, 6);
    drawCheckbox(MARGIN + 9, currentY - 47, profesor.sexo === 'FEMENINO');
    drawTextLeft('Femenino', MARGIN + 22, currentY - 47, 6);

    // Tipo Pasaporte (52%)
    const tipoW = CONTENT_WIDTH * 0.52;
    drawBox(MARGIN + sexoW, currentY - row2Height, tipoW, row2Height);
    drawTextLeft('Tipo de Pasaporte', MARGIN + sexoW + 5, currentY - 10, 6, true);
    const tiposPas = ['Corriente', 'Servicio', 'Diplomático', 'Marino', 'Oficial'];
    tiposPas.forEach((tipo, i) => {
      const checked = this.isPassportTypeChecked(tipo, passportTypeFlags);
      drawCheckbox(MARGIN + sexoW + 10, currentY - 24 - i * 9, checked);
      drawTextLeft(tipo, MARGIN + sexoW + 24, currentY - 24 - i * 9, 5.6);
    });

    // Tipo Solicitud (36%)
    const solW = CONTENT_WIDTH * 0.36;
    drawBox(MARGIN + sexoW + tipoW, currentY - row2Height, solW, row2Height);
    drawTextLeft('Tipo de Solicitud', MARGIN + sexoW + tipoW + 5, currentY - 10, 6, true);
    drawCheckbox(MARGIN + sexoW + tipoW + 14, currentY - 29, true);
    drawTextLeft('Regular', MARGIN + sexoW + tipoW + 28, currentY - 29, 6);
    drawCheckbox(MARGIN + sexoW + tipoW + 14, currentY - 47, false);
    drawTextLeft('Inmediato', MARGIN + sexoW + tipoW + 28, currentY - 47, 6);
    currentY -= row2Height;

    // 5. TERCERA FILA: Órgano solicitante y motivo
    const organoW = CONTENT_WIDTH * 0.5;
    drawBox(MARGIN, currentY - 28, organoW, 28);
    drawTextLeft('Órgano Solicitante', MARGIN + 5, currentY - 10, 6, true);
    drawTextCentered('STAFFFLOW', MARGIN, currentY - 22, organoW, 7, true);
    drawBox(MARGIN + organoW, currentY - 28, CONTENT_WIDTH - organoW, 28);
    drawTextCentered('MOTIVO DEL VIAJE', MARGIN + organoW, currentY - 10, CONTENT_WIDTH - organoW, 6, true);
    drawTextCentered('CONVENIO DE COLABORACIÓN', MARGIN + organoW, currentY - 22, CONTENT_WIDTH - organoW, 7, true);
    currentY -= 28;

    // 6. CUARTA FILA: Padres, Estatura, Colores
    const row4Height = 90;
    const estW = CONTENT_WIDTH * 0.1;
    const colorW = CONTENT_WIDTH * 0.17;
    const padresW = CONTENT_WIDTH - estW - colorW * 3;

    // Padre/Madre
    drawBox(MARGIN + estW + colorW * 3, currentY - row4Height, padresW, row4Height);
    drawTextCentered('Padre', MARGIN + estW + colorW * 3, currentY - 12, padresW, 5.6, true);
    drawTextCentered(profesor.nombrePadre || '', MARGIN + estW + colorW * 3, currentY - 34, padresW, 6);
    drawTextCentered('Madre', MARGIN + estW + colorW * 3, currentY - 52, padresW, 5.6, true);
    drawTextCentered(profesor.nombreMadre || '', MARGIN + estW + colorW * 3, currentY - 72, padresW, 6);

    // Estatura
    drawBox(MARGIN, currentY - row4Height, estW, row4Height);
    drawTextCentered('Estatura', MARGIN, currentY - 13, estW, 6, true);
    drawTextCentered(profesor.estatura ? `${profesor.estatura}m` : '', MARGIN, currentY - 45, estW, 8);

    // Color Ojos
    drawBox(MARGIN + estW, currentY - row4Height, colorW, row4Height);
    drawTextCentered('Color Ojos', MARGIN + estW, currentY - 13, colorW, 6, true);
    ['Claros', 'Negros', 'Pardos'].forEach((color, i) => {
      const checked = (profesor.colorOjos || '').toLowerCase().includes(color.toLowerCase());
      drawCheckbox(MARGIN + estW + 8, currentY - 30 - i * 14, checked);
      drawTextLeft(color, MARGIN + estW + 22, currentY - 30 - i * 14, 5.7);
    });

    // Color Piel
    drawBox(MARGIN + estW + colorW, currentY - row4Height, colorW, row4Height);
    drawTextCentered('Color de la Piel', MARGIN + estW + colorW, currentY - 13, colorW, 6, true);
    [
      ['Blanca', 'Negra'],
      ['Amarilla', 'Mulata'],
      ['Albina', ''],
    ].forEach((fila, row) => {
      fila.forEach((color, col) => {
        if (color) {
          const checked = (profesor.colorPiel || '').toLowerCase().includes(color.toLowerCase());
          drawCheckbox(MARGIN + estW + colorW + 5 + col * (colorW / 2), currentY - 30 - row * 14, checked);
          drawTextLeft(color, MARGIN + estW + colorW + 17 + col * (colorW / 2), currentY - 30 - row * 14, 5.4);
        }
      });
    });

    // Color Cabello
    drawBox(MARGIN + estW + colorW * 2, currentY - row4Height, colorW, row4Height);
    drawTextCentered('Color Cabello', MARGIN + estW + colorW * 2, currentY - 13, colorW, 6, true);
    [
      ['Canoso', 'Castaño'],
      ['Negro', 'Rojo'],
      ['Rubio', 'Otros'],
    ].forEach((fila, row) => {
      fila.forEach((color, col) => {
        const checked = (profesor.colorPelo || '').toLowerCase().includes(color.toLowerCase());
        drawCheckbox(MARGIN + estW + colorW * 2 + 5 + col * (colorW / 2), currentY - 30 - row * 14, checked);
        drawTextLeft(
          color,
          MARGIN + estW + colorW * 2 + 17 + col * (colorW / 2),
          currentY - 30 - row * 14,
          5.4,
        );
      });
    });
    currentY -= row4Height;

    // 7. CARACTERÍSTICAS ESPECIALES
    drawBox(MARGIN, currentY - 30, CONTENT_WIDTH, 30);
    drawTextCentered('Características Especiales', MARGIN, currentY - 8, CONTENT_WIDTH, 7, true);
    drawTextLeft(profesor.senasParticulares || 'Ninguna', MARGIN + 10, currentY - 20, 8);
    currentY -= 30;

    // 8. PAÍS Y CIUDADANÍA
    drawBox(MARGIN, currentY - 15, CONTENT_WIDTH / 2, 15);
    drawTextCentered('CUBA', MARGIN, currentY - 8, CONTENT_WIDTH / 2, 9, true);
    drawBox(MARGIN + CONTENT_WIDTH / 2, currentY - 15, CONTENT_WIDTH / 2, 15);
    drawTextCentered('CUBANA', MARGIN + CONTENT_WIDTH / 2, currentY - 8, CONTENT_WIDTH / 2, 9, true);
    currentY -= 15;

    // 9. DATOS DE NACIMIENTO
    const colNac = CONTENT_WIDTH / 5;
    const nacLabels = ['País Nacimiento', 'Provincia', 'Municipio/Ciudad', 'Ciudad en el extranjero', 'Ciudadanía'];
    const nacValues = [
      profesor.paisNacimiento?.nombre || 'Cuba',
      profesor.provincia?.nombre || '',
      profesor.municipio?.nombre || '',
      profesor.ciudadEnElExtranjero || '',
      'Cubana',
    ];
    nacLabels.forEach((label, i) => {
      drawBox(MARGIN + i * colNac, currentY - 25, colNac, 25);
      drawTextCentered(label, MARGIN + i * colNac, currentY - 8, colNac, 6, true);
      drawTextCentered(nacValues[i], MARGIN + i * colNac, currentY - 18, colNac, 8);
    });
    currentY -= 25;

    // 10. LICENCIADO EN EDUCACIÓN
    drawBox(MARGIN, currentY - 15, CONTENT_WIDTH, 15);
    drawTextCentered('LICENCIADO EN EDUCACIÓN', MARGIN, currentY - 8, CONTENT_WIDTH, 9, true);
    currentY -= 15;

    // 11. PROFESIÓN Y LUGAR DE TRABAJO
    const col2 = CONTENT_WIDTH / 2;
    drawBox(MARGIN, currentY - 25, col2, 25);
    drawTextCentered('Profesión', MARGIN, currentY - 8, col2, 7, true);
    drawTextCentered(profesor.cargo?.nombre || profesor.especialidad?.nombre || '', MARGIN, currentY - 18, col2, 8);
    drawBox(MARGIN + col2, currentY - 25, col2, 25);
    drawTextCentered('Lugar de Trabajo', MARGIN + col2, currentY - 8, col2, 7, true);
    drawTextCentered('MINED', MARGIN + col2, currentY - 18, col2, 8);
    currentY -= 25;

    // 12. DIRECCIÓN ACTUAL - HEADER
    drawBox(MARGIN, currentY - 18, CONTENT_WIDTH, 18);
    drawTextCentered('CUBA', MARGIN + 50, currentY - 8, 50, 9, true);
    drawTextCentered('Dirección Actual', MARGIN + CONTENT_WIDTH / 2 - 50, currentY - 8, CONTENT_WIDTH, 8, true);
    currentY -= 18;

    // 13. DIRECCIÓN FILA 1
    const col4 = CONTENT_WIDTH / 4;
    const dirLabels1 = ['País', 'Provincia', 'Municipio/Ciudad', 'Calle'];
    const dirVals1 = ['Cuba', profesor.provincia?.nombre || '', profesor.municipio?.nombre || '', profesor.calle || ''];
    dirLabels1.forEach((label, i) => {
      drawBox(MARGIN + i * col4, currentY - 25, col4, 25);
      drawTextCentered(label, MARGIN + i * col4, currentY - 8, col4, 7, true);
      drawTextCentered(dirVals1[i], MARGIN + i * col4, currentY - 18, col4, 8);
    });
    currentY -= 25;

    // 14. DIRECCIÓN FILA 2
    const col5dir = CONTENT_WIDTH / 5;
    const dirLabels2 = ['Carretera', 'Entre1', 'Entre2', 'Número', 'Km.'];
    const entreCalles = (profesor.entreCalles || '').split(' y ');
    const dirVals2 = [
      profesor.carretera || '',
      entreCalles[0] || '',
      entreCalles[1] || '',
      profesor.numero || '',
      profesor.km || '',
    ];
    dirLabels2.forEach((label, i) => {
      drawBox(MARGIN + i * col5dir, currentY - 22, col5dir, 22);
      drawTextCentered(label, MARGIN + i * col5dir, currentY - 8, col5dir, 7, true);
      drawTextCentered(dirVals2[i], MARGIN + i * col5dir, currentY - 16, col5dir, 8);
    });
    currentY -= 22;

    // 15. DIRECCIÓN FILA 3
    const dirLabels3 = ['Apto', 'CPA', 'Finca', 'Localidad', 'Circunscripción'];
    const dirVals3 = [
      profesor.apto || '',
      profesor.cpa || '',
      profesor.finca || '',
      profesor.localidad || '',
      profesor.circunscripcion || '',
    ];
    dirLabels3.forEach((label, i) => {
      drawBox(MARGIN + i * col5dir, currentY - 22, col5dir, 22);
      drawTextCentered(label, MARGIN + i * col5dir, currentY - 8, col5dir, 7, true);
      drawTextCentered(dirVals3[i], MARGIN + i * col5dir, currentY - 16, col5dir, 8);
    });

    // ========== PÁGINA 2: USO OFICIAL ==========
    const page2 = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    currentY = PAGE_HEIGHT - MARGIN;

    // 1. SOLO PARA USO OFICIAL
    drawBox(MARGIN, currentY - 28, CONTENT_WIDTH, 28, page2);
    drawTextCentered('SOLO PARA USO OFICIAL', MARGIN, currentY - 12, CONTENT_WIDTH, 12, true, page2);
    currentY -= 28;

    // 2. DEL PASAPORTE ANTERIOR
    drawBox(MARGIN, currentY - 20, CONTENT_WIDTH, 20, page2);
    drawTextLeft('Del Pasaporte Anterior', MARGIN + 5, currentY - 12, 8, true, page2);
    currentY -= 20;

    // 3. NO. PASAPORTE, FECHA, LUGAR
    const col3p2 = CONTENT_WIDTH / 3;
    ['No. Pasaporte', 'Fecha Emisión', 'Lugar Emisión'].forEach((label, i) => {
      drawBox(MARGIN + i * col3p2, currentY - 22, col3p2, 22, page2);
      drawTextCentered(label, MARGIN + i * col3p2, currentY - 8, col3p2, 7, true, page2);
    });
    currentY -= 22;

    // 4. TIPO PASAPORTE Y RAZÓN
    const tipoP2W = CONTENT_WIDTH * 0.6;
    const razonW = CONTENT_WIDTH * 0.4;

    drawBox(MARGIN, currentY - 45, tipoP2W, 45, page2);
    drawTextLeft('Tipo Pasaporte', MARGIN + 5, currentY - 12, 7, true, page2);
    ['Corriente', 'Oficial', 'Marino', 'Diplomático', 'Servicio'].forEach((tipo, i) => {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const checked = this.isPassportTypeChecked(tipo, passportTypeFlags);
      const cbX = MARGIN + 10 + col * (tipoP2W / 3);
      const cbY = currentY - 22 - row * 14;
      // Crear función checkbox para página 2
      page2.drawRectangle({
        x: cbX,
        y: cbY + 2,
        width: 8,
        height: 8,
        borderWidth: 1,
        borderColor: rgb(0, 0, 0),
      });
      if (checked) {
        page2.drawText('X', {
          x: cbX + 1.5,
          y: cbY + 3,
          size: 7,
          font: fontBold,
        });
      }
      page2.drawText(tipo, { x: cbX + 12, y: cbY + 3, size: 6, font });
    });

    drawBox(MARGIN + tipoP2W, currentY - 45, razonW, 45, page2);
    drawTextLeft('Razón de no disponibilidad:', MARGIN + tipoP2W + 5, currentY - 12, 7, true, page2);
    currentY -= 45;

    // 5. LÍNEA DIVISORIA
    drawBox(MARGIN, currentY - 6, CONTENT_WIDTH, 6, page2);
    currentY -= 6;

    // 6. CONSULADO, FUNCIONARIO, FIRMA
    const col3firma = CONTENT_WIDTH / 3;
    const firmaLabels = [
      'Consulado u Órgano de Inmig. Solicitante',
      'Nombres y Apellidos del Funcionario que revisó la solicitud',
      'Firma del Jefe que certifica',
    ];
    firmaLabels.forEach((label, i) => {
      drawBox(MARGIN + i * col3firma, currentY - 35, col3firma, 35, page2);
      drawTextCentered(label, MARGIN + i * col3firma, currentY - 18, col3firma, 6, true, page2);
    });
    currentY -= 35;

    // 7. TEXTO COMPROBATORIO
    drawBox(MARGIN, currentY - 20, CONTENT_WIDTH, 20, page2);
    drawTextCentered(
      'Para la confección del Pasaporte el Titular presentó y se comprobó con:',
      MARGIN,
      currentY - 10,
      CONTENT_WIDTH,
      8,
      true,
      page2,
    );
    currentY -= 20;

    // 8. PASAPORTE VENCIDO
    drawBox(MARGIN, currentY - 18, CONTENT_WIDTH, 18, page2);
    drawTextLeft('Pasaporte Vencido', MARGIN + 5, currentY - 10, 7, true, page2);
    currentY -= 18;
    ['Número', 'Fecha de Expedición', 'Lugar'].forEach((label, i) => {
      drawBox(MARGIN + i * col3p2, currentY - 20, col3p2, 20, page2);
      drawTextCentered(label, MARGIN + i * col3p2, currentY - 8, col3p2, 6, true, page2);
    });
    currentY -= 20;

    // 9. CERTIFICACIÓN DE NACIMIENTO
    drawBox(MARGIN, currentY - 18, CONTENT_WIDTH, 18, page2);
    drawTextLeft('Certificación de Nacimiento', MARGIN + 5, currentY - 10, 7, true, page2);
    currentY -= 18;
    ['Tomo Número', 'Folio Número', 'Registro Civil'].forEach((label, i) => {
      drawBox(MARGIN + i * col3p2, currentY - 20, col3p2, 20, page2);
      drawTextCentered(label, MARGIN + i * col3p2, currentY - 8, col3p2, 6, true, page2);
    });
    currentY -= 20;

    // 10. CARNÉ DE IDENTIDAD
    drawBox(MARGIN, currentY - 18, CONTENT_WIDTH, 18, page2);
    drawTextLeft('Carné de Identidad', MARGIN + 5, currentY - 10, 7, true, page2);
    currentY -= 18;
    drawBox(MARGIN, currentY - 20, col3p2, 20, page2);
    drawTextCentered('Número', MARGIN, currentY - 8, col3p2, 6, true, page2);
    drawTextCentered(profesor.ci, MARGIN, currentY - 16, col3p2, 9, true, page2);
    drawBox(MARGIN + col3p2, currentY - 20, col3p2, 20, page2);
    drawTextCentered('Serie', MARGIN + col3p2, currentY - 8, col3p2, 6, true, page2);
    drawBox(MARGIN + col3p2 * 2, currentY - 20, col3p2, 20, page2);
    currentY -= 20;

    // 11. INSCRIPCIÓN CONSULAR
    drawBox(MARGIN, currentY - 18, CONTENT_WIDTH, 18, page2);
    drawTextLeft('Inscripción Consular', MARGIN + 5, currentY - 10, 7, true, page2);
    currentY -= 18;
    drawBox(MARGIN, currentY - 20, col3p2, 20, page2);
    drawTextCentered('Número', MARGIN, currentY - 8, col3p2, 6, true, page2);
    drawBox(MARGIN + col3p2, currentY - 20, col3p2, 20, page2);
    drawTextCentered('De fecha', MARGIN + col3p2, currentY - 8, col3p2, 6, true, page2);
    drawBox(MARGIN + col3p2 * 2, currentY - 20, col3p2, 20, page2);
    currentY -= 20;

    // 12. OBSERVACIONES Y SELLOS
    const obsW = CONTENT_WIDTH * 0.6;
    const sellosW = CONTENT_WIDTH * 0.4;
    drawBox(MARGIN, currentY - 70, obsW, 70, page2);
    drawTextLeft('Observaciones:', MARGIN + 5, currentY - 12, 7, true, page2);
    drawBox(MARGIN + obsW, currentY - 70, sellosW, 70, page2);
    drawTextCentered('Sellos de Timbre', MARGIN + obsW, currentY - 12, sellosW, 7, true, page2);

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ============================================
  // ACTA DE EXTRANJERÍA - FORMATO OFICIAL MININT
  // Usa Puppeteer + HTML Template
  // ============================================
  async generarActaExtranjeriaPasaporte(pasaporteId: string): Promise<Buffer> {
    const pasaporte = await this.prisma.pasaporte.findUnique({
      where: { id: pasaporteId },
      include: {
        profesor: {
          include: {
            provincia: true,
            municipio: true,
            paisNacimiento: true,
            cargo: true,
            especialidad: true,
          },
        },
      },
    });

    if (!pasaporte) {
      throw new Error('Pasaporte no encontrado');
    }

    const profesor = pasaporte.profesor;
    const data = this.buildActaExtranjeriaTemplateData({
      organismo: 'STAFFFLOW',
      clave: '',
      numeroActa: pasaporte.numeroArchivo || pasaporte.numero || 'S/N',
      esSalida: true,
      tipoPasaporte: pasaporte.tipo,
      nombre: profesor.nombre,
      apellidos: profesor.apellidos,
      fechaActa: new Date(),
      paisDestino: '', // No tenemos país destino en el modelo Pasaporte
      funcion: profesor.cargo?.nombre || profesor.especialidad?.nombre || '',
    });

    return this.pdfGenerator.generarActaExtranjeria(data);
  }

  // ============================================
  // REPORTES EN PDF
  // ============================================

  async generarReporteProfesores(profesores: any[]): Promise<Buffer> {
    return this.generatePdfTableReport({
      title: 'REPORTE DE PROFESORES EN POTENCIAL',
      totalText: `Total: ${profesores.length} profesores`,
      items: profesores,
      margin: 50,
      rowHeight: 20,
      columns: [
        { label: 'CI', xOffset: 0, headerSize: 9 },
        { label: 'Nombre', xOffset: 80, headerSize: 9 },
        { label: 'Apellidos', xOffset: 200, headerSize: 9 },
        { label: 'Estado', xOffset: 350, headerSize: 9 },
        { label: 'Teléfono', xOffset: 430, headerSize: 9 },
      ],
      rowCells: (profesor) => [
        { text: profesor.ci || '', xOffset: 0, size: 8 },
        { text: profesor.nombre || '', xOffset: 80, size: 8 },
        { text: profesor.apellidos || '', xOffset: 200, size: 8 },
        { text: profesor.estadoPotencial || '', xOffset: 350, size: 8 },
        { text: profesor.telefonoMovil || '', xOffset: 430, size: 8 },
      ],
    });
  }

  async generarReportePasaportes(pasaportes: any[]): Promise<Buffer> {
    const hoy = new Date();

    return this.generatePdfTableReport({
      title: 'REPORTE DE PASAPORTES',
      totalText: `Total: ${pasaportes.length} pasaportes`,
      items: pasaportes,
      margin: 40,
      rowHeight: 20,
      columns: [
        { label: 'No.', xOffset: 0 },
        { label: 'Archivo', xOffset: 40 },
        { label: 'Profesor', xOffset: 100 },
        { label: 'Expedición', xOffset: 220 },
        { label: 'Vencimiento', xOffset: 290 },
        { label: 'Estado', xOffset: 360 },
      ],
      rowCells: (pasaporte) => {
      const vencimiento = new Date(pasaporte.fechaVencimiento);
      let estado = 'Vigente';
      if (vencimiento < hoy) estado = 'Vencido';
      else if (vencimiento < new Date(hoy.getTime() + 30 * 24 * 60 * 60 * 1000)) estado = 'Próximo';

        return [
          { text: pasaporte.numero || '', xOffset: 0 },
          { text: pasaporte.numeroArchivo || '', xOffset: 40 },
          { text: `${pasaporte.profesor?.nombre || ''} ${pasaporte.profesor?.apellidos || ''}`.substring(0, 20), xOffset: 100 },
          { text: new Date(pasaporte.fechaExpedicion).toLocaleDateString('es-CU'), xOffset: 220 },
          { text: new Date(pasaporte.fechaVencimiento).toLocaleDateString('es-CU'), xOffset: 290 },
          { text: estado, xOffset: 360 },
        ];
      },
    });
  }

  async generarReporteContratos(contratos: any[]): Promise<Buffer> {
    return this.generatePdfTableReport({
      title: 'REPORTE DE CONTRATOS',
      totalText: `Total: ${contratos.length} contratos`,
      items: contratos,
      margin: 40,
      rowHeight: 20,
      columns: [
        { label: 'No.', xOffset: 0 },
        { label: 'Profesor', xOffset: 60 },
        { label: 'País', xOffset: 180 },
        { label: 'Inicio', xOffset: 260 },
        { label: 'Fin', xOffset: 320 },
        { label: 'Estado', xOffset: 380 },
      ],
      rowCells: (contrato) => [
        { text: `${contrato.numeroConsecutivo}/${contrato.ano}`, xOffset: 0 },
        { text: `${contrato.profesor?.nombre || ''} ${contrato.profesor?.apellidos || ''}`.substring(0, 18), xOffset: 60 },
        { text: (contrato.pais?.nombre || '').substring(0, 12), xOffset: 180 },
        { text: new Date(contrato.fechaInicio).toLocaleDateString('es-CU'), xOffset: 260 },
        { text: new Date(contrato.fechaFin).toLocaleDateString('es-CU'), xOffset: 320 },
        { text: contrato.estado || '', xOffset: 380 },
      ],
    });
  }

  async generarReporteProrrogas(prorrogas: any[]): Promise<Buffer> {
    return this.generatePdfTableReport({
      title: 'REPORTE DE PRÓRROGAS',
      totalText: `Total: ${prorrogas.length} prórrogas`,
      items: prorrogas,
      margin: 40,
      rowHeight: 25,
      columns: [
        { label: 'Contrato', xOffset: 0 },
        { label: 'Prórroga', xOffset: 70 },
        { label: 'Profesor', xOffset: 130 },
        { label: 'Desde', xOffset: 240 },
        { label: 'Hasta', xOffset: 300 },
        { label: 'Motivo', xOffset: 360 },
      ],
      rowCells: (prorroga) => [
        { text: `${prorroga.contrato?.numeroConsecutivo}/${prorroga.contrato?.ano}`, xOffset: 0 },
        { text: `#${prorroga.numeroProrroga}`, xOffset: 70 },
        {
          text: `${prorroga.contrato?.profesor?.nombre || ''} ${prorroga.contrato?.profesor?.apellidos || ''}`.substring(
            0,
            15,
          ),
          xOffset: 130,
        },
        { text: new Date(prorroga.fechaDesde).toLocaleDateString('es-CU'), xOffset: 240 },
        { text: new Date(prorroga.fechaHasta).toLocaleDateString('es-CU'), xOffset: 300 },
        { text: (prorroga.motivo || '').substring(0, 20), xOffset: 360 },
      ],
    });
  }
}
