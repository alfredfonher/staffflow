import { Module } from '@nestjs/common';
import { ProfesoresController } from './controllers/profesores.controller';
import { ProfesoresService } from './services/profesores.service';
import { CsvImportService } from './services/csv-import.service';
import { AuthModule } from '../auth/auth.module';
import { TramitesModule } from '../tramites/tramites.module';
import { PapeleraModule } from '../papelera/papelera.module';

@Module({
  imports: [AuthModule, TramitesModule, PapeleraModule],
  controllers: [ProfesoresController],
  providers: [ProfesoresService, CsvImportService],
  exports: [ProfesoresService, CsvImportService],
})
export class ProfesoresModule {}
