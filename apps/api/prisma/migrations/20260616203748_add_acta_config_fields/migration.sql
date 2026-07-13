-- AlterTable
ALTER TABLE "actas_extranjeria" ADD COLUMN     "clave" TEXT,
ADD COLUMN     "esSalida" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "organismo" TEXT NOT NULL DEFAULT 'ICE';
