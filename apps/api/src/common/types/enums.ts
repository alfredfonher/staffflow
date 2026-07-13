/**
 * Application enum constants stored as strings in the database schema.
 */

export const Rol = {
  ADMIN: 'ADMIN',
  OPERADOR: 'OPERADOR',
  CONSULTA: 'CONSULTA',
} as const;
export type Rol = (typeof Rol)[keyof typeof Rol];

export const Sexo = {
  MASCULINO: 'MASCULINO',
  FEMENINO: 'FEMENINO',
} as const;
export type Sexo = (typeof Sexo)[keyof typeof Sexo];

export const NivelIngles = {
  BASICO: 'BASICO',
  INTERMEDIO: 'INTERMEDIO',
  AVANZADO: 'AVANZADO',
  NATIVO: 'NATIVO',
} as const;
export type NivelIngles = (typeof NivelIngles)[keyof typeof NivelIngles];

export const EstadoPotencial = {
  ACTIVO: 'ACTIVO',
  EN_PROCESO: 'EN_PROCESO',
  CONTRATADO: 'CONTRATADO',
  BAJA: 'BAJA',
  SUSPENDIDO: 'SUSPENDIDO',
} as const;
export type EstadoPotencial = (typeof EstadoPotencial)[keyof typeof EstadoPotencial];

export const TipoPasaporte = {
  ORDINARIO: 'ORDINARIO',
  OFICIAL: 'OFICIAL',
  DIPLOMATICO: 'DIPLOMATICO',
} as const;
export type TipoPasaporte = (typeof TipoPasaporte)[keyof typeof TipoPasaporte];

export const EstadoContrato = {
  ACTIVO: 'ACTIVO',
  PRORROGADO: 'PRORROGADO',
  CERRADO: 'CERRADO',
  CANCELADO: 'CANCELADO',
} as const;
export type EstadoContrato = (typeof EstadoContrato)[keyof typeof EstadoContrato];

export const EstadoCivil = {
  SOLTERO: 'SOLTERO',
  CASADO: 'CASADO',
  DIVORCIADO: 'DIVORCIADO',
  VIUDO: 'VIUDO',
  UNION_ESTABLE: 'UNION_ESTABLE',
} as const;
export type EstadoCivil = (typeof EstadoCivil)[keyof typeof EstadoCivil];

export const TipoRegistroPapelera = {
  PROFESOR: 'PROFESOR',
  CONTRATO: 'CONTRATO',
  PASAPORTE: 'PASAPORTE',
  VISA: 'VISA',
  PRORROGA: 'PRORROGA',
  USUARIO: 'USUARIO',
} as const;
export type TipoRegistroPapelera =
  (typeof TipoRegistroPapelera)[keyof typeof TipoRegistroPapelera];
