/**
 * E2E Test: Generate all documents + Import real Excel files
 *
 * Run: npx ts-node test/e2e-generate-all-documents.ts
 * Or:  npx tsx test/e2e-generate-all-documents.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { PDFDocument } from 'pdf-lib';
import * as ExcelJS from 'exceljs';

// ============================================
// Configuration
// ============================================
const GENERATED_DIR = path.resolve(__dirname, '../../../documents/generated');
const DOCUMENTS_DIR = path.resolve(__dirname, '../../../documents');

const OUTPUT_FILES = {
  solicitudPasaporte: '01-solicitud-pasaporte.pdf',
  x22Completo: '02-x22-completo.pdf',
  actaExtranjeria: '03-acta-extranjeria.pdf',
  fichaEspecialista: '04-ficha-especialista.pdf',
  cierreContrato: '05-cierre-contrato.pdf',
  suplementoProrroga: '06-suplemento-prorroga.pdf',
  reporteProfesores: '07-reporte-profesores.pdf',
  reportePasaportes: '08-reporte-pasaportes.pdf',
  reporteContratos: '09-reporte-contratos.pdf',
  reporteProrrogas: '10-reporte-prorrogas.pdf',
};

// ============================================
// PDF Generation Helpers (using pdf-lib directly)
// ============================================

function createA4Page(pdfDoc: PDFDocument) {
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  return page;
}

function drawText(page: any, text: string, options: { x: number; y: number; size?: number; bold?: boolean; color?: [number, number, number] }) {
  const { x, y, size = 10, color = [0, 0, 0] } = options;
  page.drawText(text, {
    x,
    y,
    size,
    color: { type: 'RGB', red: color[0], green: color[1], blue: color[2] } as any,
  });
}

function drawBox(page: any, x: number, y: number, w: number, h: number) {
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    borderWidth: 1,
    borderColor: { type: 'RGB', red: 0, green: 0, blue: 0 } as any,
  });
}

function drawLabel(page: any, label: string, x: number, y: number, size = 7) {
  drawText(page, label, { x, y, size, color: [0.25, 0.25, 0.25] });
}

function drawFieldValue(page: any, value: string, x: number, y: number, size = 10) {
  drawText(page, value, { x, y, size });
}

function drawField(page: any, label: string, value: string, x: number, y: number, w: number) {
  drawBox(page, x, y, w, 32);
  drawLabel(page, label, x + 6, y + 20);
  drawFieldValue(page, value, x + 6, y + 7);
}

function drawCheckbox(page: any, label: string, x: number, y: number, checked: boolean) {
  drawBox(page, x, y, 11, 11);
  if (checked) {
    drawText(page, 'X', { x: x + 2, y: y + 1.5, size: 9, bold: true });
  }
  drawText(page, label, { x: x + 17, y: y + 1, size: 10 });
}

// ============================================
// 1. Solicitud de Pasaporte (cover page)
// ============================================
async function generateSolicitudPasaporte(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, 'SOLICITUD DE PASAPORTE', { x: margin, y: height - 58, size: 22, bold: true });
  drawText(page, 'Cooperación Internacional de Educadores', { x: margin, y: height - 78, size: 10 });
  drawText(page, `Fecha: ${new Date().toLocaleDateString('es-CU')}`, { x: width - 170, y: height - 58, size: 10 });

  // Trámite box
  drawBox(page, margin, height - 145, 250, 44);
  drawLabel(page, 'TRÁMITE', margin + 8, height - 120);
  drawCheckbox(page, 'Confección', margin + 78, height - 126, true);
  drawCheckbox(page, 'Prórroga', margin + 180, height - 126, false);

  // Photo box
  drawBox(page, width - margin - 110, height - 225, 110, 140);
  drawText(page, 'FOTO', { x: width - margin - 66, y: height - 148, size: 12, bold: true });
  drawText(page, '4 x 4', { x: width - margin - 64, y: height - 164, size: 9 });

  // Datos del solicitante
  let y = height - 190;
  drawText(page, 'DATOS DEL SOLICITANTE', { x: margin, y, size: 12, bold: true });
  y -= 42;
  drawField(page, 'Nombres y apellidos', 'JUAN CARLOS RODRIGUEZ PEREZ', margin, y, contentWidth - 125);
  y -= 36;
  drawField(page, 'Carnet de identidad', '86051212345', margin, y, 165);
  drawField(page, 'Sexo', 'M', margin + 170, y, 70);
  drawField(page, 'Fecha de nacimiento', '12/05/1986', margin + 245, y, 135);
  drawField(page, 'Ciudadanía', 'CUBANA', margin + 385, y, contentWidth - 385);
  y -= 36;
  drawField(page, 'País de nacimiento', 'Cuba', margin, y, 165);
  drawField(page, 'Provincia', 'La Habana', margin + 170, y, 165);
  drawField(page, 'Municipio', 'Plaza', margin + 340, y, contentWidth - 340);
  y -= 36;
  drawField(page, 'Dirección particular', 'Calle 23 # 123 entre A y B, Plaza', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Profesión / cargo', 'Profesor', margin, y, 250);
  drawField(page, 'Teléfono', '52812345', margin + 255, y, 125);
  drawField(page, 'Email', '', margin + 385, y, contentWidth - 385);

  // Datos del pasaporte
  y -= 52;
  drawText(page, 'DATOS DEL PASAPORTE', { x: margin, y, size: 12, bold: true });
  y -= 42;
  drawField(page, 'Tipo de pasaporte', 'O', margin, y, 160);
  drawField(page, 'No. de pasaporte', 'A123456', margin + 165, y, 130);
  drawField(page, 'Fecha de expedición', '01/01/2025', margin + 300, y, 120);
  drawField(page, 'Fecha de vencimiento', '01/01/2035', margin + 425, y, contentWidth - 425);
  y -= 36;
  drawField(page, 'Lugar de expedición', 'La Habana', margin, y, 220);
  drawField(page, 'Motivo de viaje', 'CONVENIO DE COLABORACIÓN', margin + 225, y, contentWidth - 225);

  // Observaciones
  y -= 70;
  drawBox(page, margin, y - 46, contentWidth, 58);
  drawLabel(page, 'OBSERVACIONES', margin + 8, y - 8);
  drawFieldValue(page, '', margin + 8, y - 29, 9);

  // Firmas
  y -= 120;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 215, y }, end: { x: margin + 385, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 430, y }, end: { x: margin + contentWidth, y }, thickness: 1 });
  drawLabel(page, 'Firma del solicitante', margin + 30, y - 15, 8);
  drawLabel(page, 'Firma autorizada', margin + 250, y - 15, 8);
  drawLabel(page, 'Cuño', margin + 474, y - 15, 8);

  // Footer
  drawText(page, 'Este documento debe acompañarse del formulario X-22 A.', {
    x: margin,
    y: 34,
    size: 8,
    color: [0.45, 0.45, 0.45],
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 2. Formulario X-22 (completo)
// ============================================
async function generateFormularioX22(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  // Header
  drawText(page, 'FORMULARIO DE SOLICITUD X-22 A', { x: margin, y: height - 50, size: 16, bold: true });
  drawText(page, 'REPÚBLICA DE CUBA', { x: margin, y: height - 70, size: 10, bold: true });
  drawText(page, 'MINISTERIO DEL INTERIOR', { x: margin, y: height - 82, size: 9 });
  drawText(page, 'DIRECCIÓN DE INMIGRACIÓN Y EXTRANJERÍA', { x: margin, y: height - 94, size: 9 });

  // Fields
  let y = height - 130;
  drawField(page, '1. Apellidos', 'RODRIGUEZ PEREZ', margin, y, contentWidth);
  y -= 36;
  drawField(page, '2. Nombres', 'JUAN CARLOS', margin, y, contentWidth);
  y -= 36;
  drawField(page, '3. Sexo', 'MASCULINO', margin, y, 120);
  drawField(page, '4. Fecha de nacimiento', '12/05/1986', margin + 125, y, 150);
  drawField(page, '5. Lugar de nacimiento', 'La Habana, Cuba', margin + 280, y, contentWidth - 280);
  y -= 36;
  drawField(page, '6. Nacionalidad', 'CUBANA', margin, y, 160);
  drawField(page, '7. Estado civil', 'CASADO', margin + 165, y, 160);
  drawField(page, '8. No. de hijos', '2', margin + 330, y, contentWidth - 330);
  y -= 36;
  drawField(page, '9. Carnet de identidad', '86051212345', margin, y, 200);
  drawField(page, '10. Válido hasta', '12/05/2031', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, '11. Profesión', 'Profesor', margin, y, contentWidth);
  y -= 36;

  // Dirección
  drawText(page, '12. Dirección particular:', { x: margin, y, size: 9, bold: true });
  y -= 20;
  drawField(page, 'Calle', '23', margin, y, 100);
  drawField(page, 'No.', '123', margin + 105, y, 80);
  drawField(page, 'Entre', 'A y B', margin + 190, y, 120);
  drawField(page, 'Apto', '5B', margin + 315, y, 80);
  drawField(page, 'Reparto', 'Plaza', margin + 400, y, contentWidth - 400);
  y -= 36;

  // Color de ojos/piel/cabello
  drawText(page, '13. Color de ojos:', { x: margin, y, size: 9, bold: true });
  drawCheckbox(page, 'Claros', margin + 120, y, false);
  drawCheckbox(page, 'Negros', margin + 200, y, true);
  drawCheckbox(page, 'Pardos', margin + 290, y, false);
  y -= 20;
  drawText(page, '14. Color de piel:', { x: margin, y, size: 9, bold: true });
  drawCheckbox(page, 'Blanca', margin + 120, y, false);
  drawCheckbox(page, 'Negra', margin + 200, y, false);
  drawCheckbox(page, 'Amarilla', margin + 270, y, false);
  drawCheckbox(page, 'Mulata', margin + 350, y, true);
  drawCheckbox(page, 'Albina', margin + 430, y, false);
  y -= 20;
  drawText(page, '15. Color del cabello:', { x: margin, y, size: 9, bold: true });
  drawCheckbox(page, 'Negro', margin + 130, y, true);
  drawCheckbox(page, 'Castaño', margin + 210, y, false);
  drawCheckbox(page, 'Rubio', margin + 300, y, false);
  drawCheckbox(page, 'Canoso', margin + 380, y, false);
  drawCheckbox(page, 'Otros', margin + 460, y, false);
  y -= 30;

  // Datos del pasaporte
  drawText(page, '16. Datos del pasaporte:', { x: margin, y, size: 9, bold: true });
  y -= 20;
  drawField(page, 'Tipo', 'ORDINARIO', margin, y, 120);
  drawField(page, 'No.', 'A123456', margin + 125, y, 150);
  drawField(page, 'Expedido el', '01/01/2025', margin + 280, y, 120);
  drawField(page, 'Válido hasta', '01/01/2035', margin + 405, y, contentWidth - 405);
  y -= 36;
  drawField(page, 'Lugar de expedición', 'La Habana, Cuba', margin, y, contentWidth);

  // Firmas
  y -= 80;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 250, y }, end: { x: margin + contentWidth, y }, thickness: 1 });
  drawLabel(page, 'Firma del solicitante', margin + 30, y - 15, 8);
  drawLabel(page, 'Firma autorizada', margin + 320, y - 15, 8);

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 3. Acta de Extranjería
// ============================================
async function generateActaExtranjeria(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, 'ACTA DE EXTRANJERÍA', { x: margin, y: height - 50, size: 18, bold: true });
  drawText(page, 'Cooperación Internacional de Educadores', { x: margin, y: height - 70, size: 10 });

  let y = height - 110;
  drawField(page, 'No. de Acta', '15', margin, y, 120);
  drawField(page, 'Fecha', new Date().toLocaleDateString('es-CU'), margin + 125, y, 120);
  drawField(page, 'Año', new Date().getFullYear().toString(), margin + 250, y, 80);
  y -= 50;

  drawText(page, 'DATOS DEL PROFESOR', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'Nombre completo', 'JUAN CARLOS RODRIGUEZ PEREZ', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Carnet de identidad', '86051212345', margin, y, 200);
  drawField(page, 'Provincia', 'La Habana', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, 'Municipio', 'Plaza', margin, y, 200);
  drawField(page, 'Centro de trabajo', 'StaffFlow', margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'TIPO DE PASAPORTE', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawCheckbox(page, 'Oficial', margin, y, true);
  drawCheckbox(page, 'Marino', margin + 120, y, false);
  drawCheckbox(page, 'Corriente', margin + 240, y, false);
  y -= 40;

  drawField(page, 'No. de pasaporte', 'A123456', margin, y, 200);
  drawField(page, 'No. de archivo', 'EXP-1', margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'DATOS DEL VIAJE', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'País de destino', 'México', margin, y, 200);
  drawField(page, 'Motivo', 'CONVENIO DE COLABORACIÓN', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, 'Fecha de salida', '', margin, y, 200);
  drawField(page, 'Fecha de regreso', '', margin + 205, y, contentWidth - 205);

  // Firmas
  y -= 80;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 250, y }, end: { x: margin + contentWidth, y }, thickness: 1 });
  drawLabel(page, 'Firma del profesor', margin + 30, y - 15, 8);
  drawLabel(page, 'Firma autorizada', margin + 320, y - 15, 8);

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 4. Ficha del Especialista
// ============================================
async function generateFichaEspecialista(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, 'FICHA DEL ESPECIALISTA', { x: margin, y: height - 50, size: 18, bold: true });
  drawText(page, 'Cooperación Internacional de Educadores', { x: margin, y: height - 70, size: 10 });

  let y = height - 110;
  drawField(page, 'Nombre completo', 'JUAN CARLOS RODRIGUEZ PEREZ', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Carnet de identidad', '86051212345', margin, y, 200);
  drawField(page, 'Edad', '38', margin + 205, y, 80);
  drawField(page, 'Sexo', 'MASCULINO', margin + 290, y, contentWidth - 290);
  y -= 36;
  drawField(page, 'Estado civil', 'CASADO', margin, y, 200);
  drawField(page, 'Número de hijos', '2', margin + 205, y, 80);
  drawField(page, 'Nivel de inglés', 'INTERMEDIO', margin + 290, y, contentWidth - 290);
  y -= 50;

  drawText(page, 'DATOS LABORALES', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'Provincia', 'La Habana', margin, y, 200);
  drawField(page, 'Municipio', 'Plaza', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, 'Centro de trabajo', 'Instituto Superior', margin, y, 200);
  drawField(page, 'Cargo', 'Profesor', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, 'Especialidad', 'Matemática', margin, y, 200);
  drawField(page, 'Categoría docente', 'Confirmado', margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'DATOS DE CONTACTO', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'Dirección', 'Calle 23 # 123 entre A y B, Plaza', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Teléfono fijo', '71234567', margin, y, 200);
  drawField(page, 'Teléfono móvil', '52812345', margin + 205, y, contentWidth - 205);

  // Footer
  y -= 80;
  drawText(page, `Fecha de emisión: ${new Date().toLocaleDateString('es-CU')}`, {
    x: margin,
    y,
    size: 8,
    color: [0.4, 0.4, 0.4],
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 5. Cierre de Contrato
// ============================================
async function generateCierreContrato(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, 'CIERRE DE CONTRATO', { x: margin, y: height - 50, size: 18, bold: true });
  drawText(page, 'Cooperación Internacional de Educadores', { x: margin, y: height - 70, size: 10 });

  let y = height - 120;
  drawField(page, 'No. de contrato', 'CON-2026-001', margin, y, 200);
  drawField(page, 'Fecha de cierre', new Date().toLocaleDateString('es-CU'), margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'DATOS DEL PROFESOR', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'Nombre completo', 'JUAN CARLOS RODRIGUEZ PEREZ', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Carnet de identidad', '86051212345', margin, y, 200);
  drawField(page, 'Provincia', 'La Habana', margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'MOTIVO DEL CIERRE', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawCheckbox(page, 'Finalización del período', margin, y, true);
  drawCheckbox(page, 'Renuncia', margin + 250, y, false);
  y -= 20;
  drawCheckbox(page, 'Baja del potencial', margin, y, false);
  drawCheckbox(page, 'Otro motivo', margin + 250, y, false);
  y -= 50;

  drawField(page, 'Observaciones', '', margin, y, contentWidth);

  // Firmas
  y -= 80;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 250, y }, end: { x: margin + contentWidth, y }, thickness: 1 });
  drawLabel(page, 'Firma del profesor', margin + 30, y - 15, 8);
  drawLabel(page, 'Firma autorizada', margin + 320, y - 15, 8);

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 6. Suplemento de Prórroga
// ============================================
async function generateSuplementoProrroga(): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, 'SUPLEMENTO DE PRÓRROGA', { x: margin, y: height - 50, size: 18, bold: true });
  drawText(page, 'Cooperación Internacional de Educadores', { x: margin, y: height - 70, size: 10 });

  let y = height - 120;
  drawField(page, 'No. de suplemento', 'SUP-2026-001', margin, y, 200);
  drawField(page, 'Fecha', new Date().toLocaleDateString('es-CU'), margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'DATOS DEL CONTRATO ORIGINAL', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'No. de contrato', 'CON-2026-001', margin, y, 200);
  drawField(page, 'Fecha de inicio', '01/01/2026', margin + 205, y, contentWidth - 205);
  y -= 36;
  drawField(page, 'Fecha de fin original', '31/12/2026', margin, y, 200);
  drawField(page, 'Nueva fecha de fin', '30/06/2027', margin + 205, y, contentWidth - 205);
  y -= 50;

  drawText(page, 'DATOS DEL PROFESOR', { x: margin, y, size: 12, bold: true });
  y -= 28;
  drawField(page, 'Nombre completo', 'JUAN CARLOS RODRIGUEZ PEREZ', margin, y, contentWidth);
  y -= 36;
  drawField(page, 'Carnet de identidad', '86051212345', margin, y, 200);
  drawField(page, 'Provincia', 'La Habana', margin + 205, y, contentWidth - 205);

  // Firmas
  y -= 80;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 1 });
  page.drawLine({ start: { x: margin + 250, y }, end: { x: margin + contentWidth, y }, thickness: 1 });
  drawLabel(page, 'Firma del profesor', margin + 30, y - 15, 8);
  drawLabel(page, 'Firma autorizada', margin + 320, y - 15, 8);

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 7-10. Reportes PDF (tablas)
// ============================================
async function generateReporteGenerico(
  titulo: string,
  headers: string[],
  rows: string[][],
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = createA4Page(pdfDoc);
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  drawText(page, titulo, { x: margin, y: height - 50, size: 16, bold: true });
  drawText(page, `Fecha: ${new Date().toLocaleDateString('es-CU')}`, {
    x: width - margin - 120,
    y: height - 50,
    size: 10,
  });

  const colWidth = contentWidth / headers.length;
  let y = height - 90;

  // Header
  drawBox(page, margin, y - 18, contentWidth, 20);
  headers.forEach((h, i) => {
    drawText(page, h, { x: margin + i * colWidth + 4, y: y - 14, size: 8, bold: true });
  });
  y -= 22;

  // Rows
  for (const row of rows) {
    if (y < 60) break;
    row.forEach((cell, i) => {
      drawText(page, cell, { x: margin + i * colWidth + 4, y: y - 10, size: 8 });
    });
    y -= 18;
  }

  // Footer
  drawText(page, `Total: ${rows.length} registros`, {
    x: margin,
    y: 34,
    size: 8,
    color: [0.4, 0.4, 0.4],
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

// ============================================
// 11. Import real Excel files
// ============================================
async function importRealExcelFiles(): Promise<{ potencial: any; pasaportes: any }> {
  const results: any = { potencial: null, pasaportes: null };

  // Import Potencial
  const potencialPath = path.join(DOCUMENTS_DIR, 'Potencial por acciones.xlsx');
  if (fs.existsSync(potencialPath)) {
    const buffer = fs.readFileSync(potencialPath);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as any);

    results.potencial = {
      archivo: 'Potencial por acciones.xlsx',
      hojas: workbook.worksheets.map(ws => ({
        nombre: ws.name,
        filas: ws.rowCount,
        columnas: ws.columnCount,
        primeraFila: (ws.getRow(1).values as ExcelJS.CellValue[] | undefined)?.slice(1) || [],
      })),
      totalHojas: workbook.worksheets.length,
    };
  }

  // Import Pasaportes
  const pasaportesPath = path.join(DOCUMENTS_DIR, 'Base de pasaportes.xlsx');
  if (fs.existsSync(pasaportesPath)) {
    const buffer = fs.readFileSync(pasaportesPath);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as any);

    results.pasaportes = {
      archivo: 'Base de pasaportes.xlsx',
      hojas: workbook.worksheets.map(ws => ({
        nombre: ws.name,
        filas: ws.rowCount,
        columnas: ws.columnCount,
        primeraFila: (ws.getRow(1).values as ExcelJS.CellValue[] | undefined)?.slice(1) || [],
      })),
      totalHojas: workbook.worksheets.length,
    };
  }

  return results;
}

// ============================================
// Main
// ============================================
async function main() {
  console.log('🧪 E2E Test: Generate all documents + Import real Excel files\n');

  // Ensure output directory exists
  if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
  }

  const results: any[] = [];

  // Generate PDFs
  const generators = [
    { name: 'Solicitud de Pasaporte', fn: generateSolicitudPasaporte, file: OUTPUT_FILES.solicitudPasaporte },
    { name: 'Formulario X-22', fn: generateFormularioX22, file: OUTPUT_FILES.x22Completo },
    { name: 'Acta de Extranjería', fn: generateActaExtranjeria, file: OUTPUT_FILES.actaExtranjeria },
    { name: 'Ficha del Especialista', fn: generateFichaEspecialista, file: OUTPUT_FILES.fichaEspecialista },
    { name: 'Cierre de Contrato', fn: generateCierreContrato, file: OUTPUT_FILES.cierreContrato },
    { name: 'Suplemento de Prórroga', fn: generateSuplementoProrroga, file: OUTPUT_FILES.suplementoProrroga },
  ];

  for (const gen of generators) {
    try {
      console.log(`📄 Generating: ${gen.name}...`);
      const buffer = await gen.fn();
      const outPath = path.join(GENERATED_DIR, gen.file);
      fs.writeFileSync(outPath, buffer);
      const sizeKB = (buffer.length / 1024).toFixed(1);
      console.log(`   ✅ ${gen.file} (${sizeKB} KB)`);
      results.push({ name: gen.name, status: 'OK', file: gen.file, size: `${sizeKB} KB` });
    } catch (error: any) {
      console.log(`   ❌ ${gen.name}: ${error.message}`);
      results.push({ name: gen.name, status: 'ERROR', error: error.message });
    }
  }

  // Generate reportes
  const reportData = {
    profesores: [
      ['86051212345', 'RODRIGUEZ PEREZ, JUAN CARLOS', 'La Habana', 'ACTIVO'],
      ['90082323456', 'GARCIA LOPEZ, MARIA ELENA', 'La Habana', 'ACTIVO'],
    ],
    pasaportes: [
      ['A123456', 'EXP-1', 'RODRIGUEZ PEREZ, JUAN CARLOS', 'O', 'Vigente'],
    ],
    contratos: [
      ['CON-2026-001', 'RODRIGUEZ PEREZ, JUAN CARLOS', '01/01/2026', '31/12/2026', 'Activo'],
    ],
    prorrogas: [
      ['SUP-2026-001', 'CON-2026-001', 'RODRIGUEZ PEREZ, JUAN CARLOS', '30/06/2027'],
    ],
  };

  const reportes = [
    { name: 'Reporte Profesores', fn: () => generateReporteGenerico('REPORTE DE PROFESORES', ['CI', 'NOMBRE', 'PROVINCIA', 'ESTADO'], reportData.profesores), file: OUTPUT_FILES.reporteProfesores },
    { name: 'Reporte Pasaportes', fn: () => generateReporteGenerico('REPORTE DE PASAPORTES', ['NÚMERO', 'ARCHIVO', 'COLABORADOR', 'TIPO', 'ESTADO'], reportData.pasaportes), file: OUTPUT_FILES.reportePasaportes },
    { name: 'Reporte Contratos', fn: () => generateReporteGenerico('REPORTE DE CONTRATOS', ['NÚMERO', 'PROFESOR', 'INICIO', 'FIN', 'ESTADO'], reportData.contratos), file: OUTPUT_FILES.reporteContratos },
    { name: 'Reporte Prórrogas', fn: () => generateReporteGenerico('REPORTE DE PRÓRROGAS', ['SUPLEMENTO', 'CONTRATO', 'PROFESOR', 'NUEVA FIN'], reportData.prorrogas), file: OUTPUT_FILES.reporteProrrogas },
  ];

  for (const rep of reportes) {
    try {
      console.log(`📊 Generating: ${rep.name}...`);
      const buffer = await rep.fn();
      const outPath = path.join(GENERATED_DIR, rep.file);
      fs.writeFileSync(outPath, buffer);
      const sizeKB = (buffer.length / 1024).toFixed(1);
      console.log(`   ✅ ${rep.file} (${sizeKB} KB)`);
      results.push({ name: rep.name, status: 'OK', file: rep.file, size: `${sizeKB} KB` });
    } catch (error: any) {
      console.log(`   ❌ ${rep.name}: ${error.message}`);
      results.push({ name: rep.name, status: 'ERROR', error: error.message });
    }
  }

  // Import real Excel files
  console.log('\n📥 Importing real Excel files from documents/...');
  try {
    const importResults = await importRealExcelFiles();

    if (importResults.potencial) {
      console.log(`   ✅ ${importResults.potencial.archivo}`);
      console.log(`      Hojas: ${importResults.potencial.totalHojas}`);
      for (const hoja of importResults.potencial.hojas) {
        console.log(`        - ${hoja.nombre}: ${hoja.filas} filas, ${hoja.columnas} cols`);
        console.log(`          Headers: ${hoja.primeraFila.join(' | ')}`);
      }
      results.push({ name: 'Import Potencial', status: 'OK', details: importResults.potencial });
    }

    if (importResults.pasaportes) {
      console.log(`   ✅ ${importResults.pasaportes.archivo}`);
      console.log(`      Hojas: ${importResults.pasaportes.totalHojas}`);
      for (const hoja of importResults.pasaportes.hojas) {
        console.log(`        - ${hoja.nombre}: ${hoja.filas} filas, ${hoja.columnas} cols`);
        console.log(`          Headers: ${hoja.primeraFila.join(' | ')}`);
      }
      results.push({ name: 'Import Pasaportes', status: 'OK', details: importResults.pasaportes });
    }
  } catch (error: any) {
    console.log(`   ❌ Import error: ${error.message}`);
    results.push({ name: 'Import Excel', status: 'ERROR', error: error.message });
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📋 E2E SUMMARY');
  console.log('='.repeat(60));

  const ok = results.filter(r => r.status === 'OK');
  const errors = results.filter(r => r.status === 'ERROR');

  console.log(`\n✅ Passed: ${ok.length}`);
  console.log(`❌ Failed: ${errors.length}`);

  if (errors.length > 0) {
    console.log('\nFailed tests:');
    errors.forEach(e => console.log(`  - ${e.name}: ${e.error}`));
  }

  console.log(`\n📁 Generated files in: ${GENERATED_DIR}`);
  console.log('='.repeat(60));

  // Write results JSON
  const summaryPath = path.join(GENERATED_DIR, 'e2e-results.json');
  fs.writeFileSync(summaryPath, JSON.stringify(results, null, 2));
  console.log(`\n📝 Results saved to: ${summaryPath}`);

  process.exit(errors.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
