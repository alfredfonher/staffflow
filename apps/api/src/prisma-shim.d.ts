/**
 * Type shim for enum-like values modeled as strings in the Prisma schema.
 */

declare module '@prisma/client' {
  export enum Rol {
    ADMIN = 'ADMIN',
    OPERADOR = 'OPERADOR',
    CONSULTA = 'CONSULTA',
  }

  export enum Sexo {
    MASCULINO = 'MASCULINO',
    FEMENINO = 'FEMENINO',
  }

  export enum NivelIngles {
    BASICO = 'BASICO',
    INTERMEDIO = 'INTERMEDIO',
    AVANZADO = 'AVANZADO',
  }

  export enum EstadoPotencial {
    PENDIENTE = 'PENDIENTE',
    APROBADO = 'APROBADO',
    RECHAZADO = 'RECHAZADO',
  }

  export enum TipoPasaporte {
    ORDINARIO = 'ORDINARIO',
    OFICIAL = 'OFICIAL',
    DIPLOMATICO = 'DIPLOMATICO',
  }

  export enum EstadoContrato {
    VIGENTE = 'VIGENTE',
    VENCIDO = 'VENCIDO',
    CANCELADO = 'CANCELADO',
  }

  export enum EstadoCivil {
    SOLTERO = 'SOLTERO',
    CASADO = 'CASADO',
    DIVORCIADO = 'DIVORCIADO',
    VIUDO = 'VIUDO',
    UNION_CONSENSUAL = 'UNION_CONSENSUAL',
  }

  export enum TipoRegistroPapelera {
    PROFESOR = 'PROFESOR',
    CONTRATO = 'CONTRATO',
    PASAPORTE = 'PASAPORTE',
    VISA = 'VISA',
    ACTA_EXTRANJERIA = 'ACTA_EXTRANJERIA',
  }
}
