import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import * as Handlebars from 'handlebars';
import * as puppeteer from 'puppeteer';
import * as fs from 'fs';
import * as path from 'path';

type ActaExtranjeriaPdfData = {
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
  logoDataUri?: string;
};

@Injectable()
export class PdfGeneratorService {
  private readonly logger = new Logger(PdfGeneratorService.name);

  private getPuppeteerLaunchOptions(): puppeteer.PuppeteerLaunchOptions {
    const executablePath =
      process.env.PUPPETEER_EXECUTABLE_PATH || this.findBrowserExecutablePath();

    return {
      headless: true,
      executablePath: executablePath || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    };
  }

  private findBrowserExecutablePath(): string | undefined {
    const possiblePaths = [
      '/usr/bin/google-chrome-stable',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
    ];

    for (const browserPath of possiblePaths) {
      if (fs.existsSync(browserPath)) return browserPath;
    }

    return undefined;
  }

  private findTemplatePath(templateName: string): string {
    const possiblePaths = [
      path.join(__dirname, '..', '..', '..', 'templates', templateName),
      path.join(__dirname, '..', '..', '..', '..', 'templates', templateName),
      path.join(process.cwd(), 'src', 'templates', templateName),
      path.join(process.cwd(), 'apps', 'api', 'src', 'templates', templateName),
    ];

    for (const templatePath of possiblePaths) {
      if (fs.existsSync(templatePath)) return templatePath;
    }

    this.logger.warn(`Template ${templateName} no encontrado en rutas conocidas; se validará como requerido antes de renderizar.`);
    return possiblePaths[0];
  }

  private findLogoPath(): string | null {
    const possiblePaths = [
      path.join(process.cwd(), '../web/public/favicon.ico'),
      path.join(process.cwd(), '../../apps/web/public/favicon.ico'),
      path.join(process.cwd(), 'web/public/favicon.ico'),
      path.join(process.cwd(), 'apps/web/public/favicon.ico'),
      path.join(__dirname, '..', '..', '..', 'web', 'public', 'favicon.ico'),
    ];

    for (const logoPath of possiblePaths) {
      if (fs.existsSync(logoPath)) return logoPath;
    }

    return null;
  }

  private buildLogoDataUri(): string | undefined {
    const logoPath = this.findLogoPath();
    if (!logoPath) return undefined;

    const buffer = fs.readFileSync(logoPath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  }

  private async renderHtmlTemplateToPdf(
    templateName: string,
    data: ActaExtranjeriaPdfData,
  ): Promise<Buffer> {
    const templatePath = this.findTemplatePath(templateName);

    if (!fs.existsSync(templatePath)) {
      this.logger.error(`Template ${templateName} no encontrado para generación oficial.`);
      throw new HttpException(
        `No se encontró el template requerido: ${templateName}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const templateContent = await fs.promises.readFile(templatePath, 'utf8');
    const template = Handlebars.compile(templateContent);
    const html = template({
      ...data,
      paisDestino: data.paisDestino || '',
      funcion: data.funcion || '',
      logoDataUri: data.logoDataUri || this.buildLogoDataUri(),
    });

    let browser: puppeteer.Browser | null = null;

    try {
      browser = await puppeteer.launch(this.getPuppeteerLaunchOptions());

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      await page.emulateMediaType('screen');
      await page.addStyleTag({
        content: '@page { size: A4; margin: 0; } body { margin: 0; }',
      });

      const pdfBytes = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '0mm',
          right: '0mm',
          bottom: '0mm',
          left: '0mm',
        },
      });

      return Buffer.from(pdfBytes);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error generando PDF oficial desde HTML: ${message}`);
      throw new HttpException(
        'No se pudo generar el PDF oficial del acta de extranjería',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  private async generatePdfFromTemplate(
    templateName: string,
    data: ActaExtranjeriaPdfData,
    _filename: string,
  ): Promise<Buffer> {
    return this.renderHtmlTemplateToPdf(templateName, data);
  }

  async generarActaExtranjeria(data: ActaExtranjeriaPdfData): Promise<Buffer> {
    return this.generatePdfFromTemplate('acta-extranjeria.html', {
      ...data,
    }, 'acta-extranjeria');
  }
}
