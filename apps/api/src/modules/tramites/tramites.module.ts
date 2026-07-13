import { Module } from '@nestjs/common';
import { PasaportesController } from './controllers/pasaportes.controller';
import { VisasController } from './controllers/visas.controller';
import { PasaportesService } from './services/pasaportes.service';
import { VisasService } from './services/visas.service';
import { PdfService } from './services/pdf.service';
import { PdfGeneratorService } from './services/pdf-generator.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PasaportesController, VisasController],
  providers: [PasaportesService, VisasService, PdfService, PdfGeneratorService],
  exports: [PasaportesService, VisasService, PdfService, PdfGeneratorService],
})
export class TramitesModule {}
