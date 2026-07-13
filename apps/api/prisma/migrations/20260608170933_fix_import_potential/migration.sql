-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "rol" TEXT NOT NULL DEFAULT 'OPERADOR',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provincias" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provincias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "municipios" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "provincia_id" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "municipios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paises" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombre_es" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cargos" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cargos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "especialidades" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "especialidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_docentes" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categorias_docentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profesores" (
    "id" TEXT NOT NULL,
    "ci" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fecha_nacimiento" TIMESTAMP(3),
    "edad" INTEGER,
    "sexo" TEXT,
    "color_piel" TEXT,
    "color_ojos" TEXT,
    "color_pelo" TEXT,
    "estatura" DOUBLE PRECISION,
    "peso" DOUBLE PRECISION,
    "senas_particulares" TEXT,
    "direccion" TEXT,
    "pais_nacimiento_id" TEXT,
    "ciudad_en_el_extranjero" TEXT,
    "calle" TEXT,
    "numero" TEXT,
    "entre_calles" TEXT,
    "apto" TEXT,
    "cpa" TEXT,
    "finca" TEXT,
    "localidad" TEXT,
    "circunscripcion" TEXT,
    "carretera" TEXT,
    "km" TEXT,
    "provincia_id" TEXT,
    "municipio_id" TEXT,
    "cargo_id" TEXT,
    "especialidad_id" TEXT,
    "categoria_docente_id" TEXT,
    "anos_experiencia" INTEGER NOT NULL DEFAULT 0,
    "estado_civil" TEXT,
    "cantidad_hijos" INTEGER NOT NULL DEFAULT 0,
    "nombre_padre" TEXT,
    "nombre_madre" TEXT,
    "conyuge" TEXT,
    "militancia_pcc" BOOLEAN NOT NULL DEFAULT false,
    "militancia_ujc" BOOLEAN NOT NULL DEFAULT false,
    "accion_colaboracion" TEXT,
    "accion_colaboracion_id" TEXT,
    "import_batch_id" TEXT,
    "familiar_aviso_nombre" TEXT,
    "familiar_aviso_telefono" TEXT,
    "telefono_fijo" TEXT,
    "telefono_movil" TEXT,
    "email" TEXT,
    "nivel_ingles" TEXT,
    "ano_graduado" INTEGER,
    "centro_graduacion" TEXT,
    "nota_promedio" DOUBLE PRECISION,
    "estado_potencial" TEXT NOT NULL DEFAULT 'ACTIVO',
    "observaciones" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "profesores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pasaportes" (
    "id" TEXT NOT NULL,
    "profesor_id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "numero_archivo" TEXT,
    "fecha_expedicion" TIMESTAMP(3),
    "fecha_vencimiento" TIMESTAMP(3) NOT NULL,
    "lugar_expedicion" TEXT,
    "observaciones" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pasaportes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visas" (
    "id" TEXT NOT NULL,
    "pasaporte_id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "numero" TEXT,
    "fecha_emision" TIMESTAMP(3) NOT NULL,
    "fecha_vencimiento" TIMESTAMP(3) NOT NULL,
    "pais_emision" TEXT NOT NULL,
    "numero_entradas" INTEGER NOT NULL DEFAULT 1,
    "duracion_dias" INTEGER NOT NULL,
    "observaciones" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contratos" (
    "id" TEXT NOT NULL,
    "numero_consecutivo" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "profesor_id" TEXT NOT NULL,
    "pais_id" TEXT NOT NULL,
    "fecha_inicio" TIMESTAMP(3) NOT NULL,
    "fecha_fin" TIMESTAMP(3) NOT NULL,
    "funcion" TEXT NOT NULL,
    "centro_trabajo" TEXT NOT NULL,
    "direccion_trabajo" TEXT,
    "salario_mensual" DOUBLE PRECISION,
    "moneda" TEXT NOT NULL DEFAULT 'USD',
    "estado" TEXT NOT NULL DEFAULT 'ACTIVO',
    "fecha_firma" TIMESTAMP(3),
    "fecha_recepcion" TIMESTAMP(3),
    "fecha_cierre" TIMESTAMP(3),
    "motivo_cierre" TEXT,
    "documento_url" TEXT,
    "observaciones" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT,
    "updated_by" TEXT,

    CONSTRAINT "contratos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prorrogas" (
    "id" TEXT NOT NULL,
    "contrato_id" TEXT NOT NULL,
    "numero_prorroga" INTEGER NOT NULL,
    "fecha_desde" TIMESTAMP(3) NOT NULL,
    "fecha_hasta" TIMESTAMP(3) NOT NULL,
    "motivo" TEXT NOT NULL,
    "observaciones" TEXT,
    "documento_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT,

    CONSTRAINT "prorrogas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "configuraciones" (
    "id" TEXT NOT NULL,
    "clave" TEXT NOT NULL,
    "valor" TEXT NOT NULL,
    "descripcion" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "configuraciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "firmas_autorizadas" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "firmas_autorizadas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actas_extranjeria" (
    "id" TEXT NOT NULL,
    "numero_acta" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "profesor_id" TEXT NOT NULL,
    "fecha_acta" TIMESTAMP(3) NOT NULL,
    "funcion" TEXT NOT NULL,
    "pais_destino_id" TEXT NOT NULL,
    "observaciones" TEXT,
    "documento_url" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "actas_extranjeria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "importaciones_historial" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "total_registros" INTEGER NOT NULL,
    "exitosos" INTEGER NOT NULL,
    "errores" INTEGER NOT NULL,
    "saltados" INTEGER NOT NULL,
    "detalle" TEXT,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "importaciones_historial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs_auditoria" (
    "id" TEXT NOT NULL,
    "tabla" TEXT NOT NULL,
    "operacion" TEXT NOT NULL,
    "registro_id" TEXT NOT NULL,
    "datos_anteriores" TEXT,
    "datos_nuevos" TEXT,
    "usuario_id" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logs_auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acciones_colaboracion" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "acciones_colaboracion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "total_registros" INTEGER NOT NULL,
    "creados" INTEGER NOT NULL DEFAULT 0,
    "actualizados" INTEGER NOT NULL DEFAULT 0,
    "errores" INTEGER NOT NULL DEFAULT 0,
    "saltados" INTEGER NOT NULL DEFAULT 0,
    "detalle" TEXT,
    "usuario_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bajas_log" (
    "id" TEXT NOT NULL,
    "profesor_id" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "batch_id" TEXT,
    "usuario_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bajas_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profesores_papelera" (
    "id" TEXT NOT NULL,
    "profesor_id" TEXT NOT NULL,
    "datos" TEXT NOT NULL,
    "relacionados" TEXT,
    "eliminado_por" TEXT NOT NULL,
    "nombre_usuario" TEXT,
    "motivo" TEXT,
    "restored_at" TIMESTAMP(3),
    "restored_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profesores_papelera_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "papelera" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "registro_id" TEXT NOT NULL,
    "datos" TEXT NOT NULL,
    "relacionados" TEXT,
    "eliminado_por" TEXT NOT NULL,
    "nombre_usuario" TEXT,
    "motivo" TEXT,
    "restored_at" TIMESTAMP(3),
    "restored_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "papelera_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_username_key" ON "usuarios"("username");
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");
CREATE UNIQUE INDEX "provincias_codigo_key" ON "provincias"("codigo");
CREATE UNIQUE INDEX "municipios_codigo_provincia_id_key" ON "municipios"("codigo", "provincia_id");
CREATE UNIQUE INDEX "paises_codigo_key" ON "paises"("codigo");
CREATE UNIQUE INDEX "cargos_codigo_key" ON "cargos"("codigo");
CREATE UNIQUE INDEX "especialidades_codigo_key" ON "especialidades"("codigo");
CREATE UNIQUE INDEX "categorias_docentes_codigo_key" ON "categorias_docentes"("codigo");
CREATE UNIQUE INDEX "profesores_ci_key" ON "profesores"("ci");
CREATE INDEX "profesores_nombre_idx" ON "profesores"("nombre");
CREATE INDEX "profesores_apellidos_idx" ON "profesores"("apellidos");
CREATE INDEX "profesores_ci_idx" ON "profesores"("ci");
CREATE INDEX "profesores_provincia_id_idx" ON "profesores"("provincia_id");
CREATE INDEX "profesores_estado_potencial_idx" ON "profesores"("estado_potencial");
CREATE INDEX "pasaportes_profesor_id_idx" ON "pasaportes"("profesor_id");
CREATE INDEX "pasaportes_fecha_vencimiento_idx" ON "pasaportes"("fecha_vencimiento");
CREATE UNIQUE INDEX "pasaportes_numero_key" ON "pasaportes"("numero");
CREATE INDEX "visas_pasaporte_id_idx" ON "visas"("pasaporte_id");
CREATE INDEX "visas_fecha_vencimiento_idx" ON "visas"("fecha_vencimiento");
CREATE INDEX "contratos_profesor_id_idx" ON "contratos"("profesor_id");
CREATE INDEX "contratos_fecha_inicio_fecha_fin_idx" ON "contratos"("fecha_inicio", "fecha_fin");
CREATE INDEX "contratos_estado_idx" ON "contratos"("estado");
CREATE UNIQUE INDEX "contratos_numero_consecutivo_ano_key" ON "contratos"("numero_consecutivo", "ano");
CREATE INDEX "prorrogas_contrato_id_idx" ON "prorrogas"("contrato_id");
CREATE UNIQUE INDEX "prorrogas_contrato_id_numero_prorroga_key" ON "prorrogas"("contrato_id", "numero_prorroga");
CREATE UNIQUE INDEX "configuraciones_clave_key" ON "configuraciones"("clave");
CREATE UNIQUE INDEX "firmas_autorizadas_nombre_apellidos_key" ON "firmas_autorizadas"("nombre", "apellidos");
CREATE INDEX "actas_extranjeria_profesor_id_idx" ON "actas_extranjeria"("profesor_id");
CREATE INDEX "actas_extranjeria_fecha_acta_idx" ON "actas_extranjeria"("fecha_acta");
CREATE UNIQUE INDEX "actas_extranjeria_numero_acta_ano_key" ON "actas_extranjeria"("numero_acta", "ano");
CREATE INDEX "importaciones_historial_user_id_idx" ON "importaciones_historial"("user_id");
CREATE INDEX "importaciones_historial_created_at_idx" ON "importaciones_historial"("created_at");
CREATE INDEX "logs_auditoria_tabla_registro_id_idx" ON "logs_auditoria"("tabla", "registro_id");
CREATE INDEX "logs_auditoria_created_at_idx" ON "logs_auditoria"("created_at");
CREATE UNIQUE INDEX "acciones_colaboracion_codigo_key" ON "acciones_colaboracion"("codigo");
CREATE UNIQUE INDEX "profesores_papelera_profesor_id_key" ON "profesores_papelera"("profesor_id");
CREATE INDEX "papelera_tipo_idx" ON "papelera"("tipo");
CREATE INDEX "papelera_registro_id_idx" ON "papelera"("registro_id");
CREATE INDEX "papelera_eliminado_por_idx" ON "papelera"("eliminado_por");
CREATE INDEX "papelera_created_at_idx" ON "papelera"("created_at");
CREATE INDEX "papelera_restored_at_idx" ON "papelera"("restored_at");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "municipios" ADD CONSTRAINT "municipios_provincia_id_fkey" FOREIGN KEY ("provincia_id") REFERENCES "provincias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_provincia_id_fkey" FOREIGN KEY ("provincia_id") REFERENCES "provincias"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_municipio_id_fkey" FOREIGN KEY ("municipio_id") REFERENCES "municipios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_pais_nacimiento_id_fkey" FOREIGN KEY ("pais_nacimiento_id") REFERENCES "paises"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_cargo_id_fkey" FOREIGN KEY ("cargo_id") REFERENCES "cargos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_especialidad_id_fkey" FOREIGN KEY ("especialidad_id") REFERENCES "especialidades"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_categoria_docente_id_fkey" FOREIGN KEY ("categoria_docente_id") REFERENCES "categorias_docentes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_accion_colaboracion_id_fkey" FOREIGN KEY ("accion_colaboracion_id") REFERENCES "acciones_colaboracion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profesores" ADD CONSTRAINT "profesores_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "pasaportes" ADD CONSTRAINT "pasaportes_profesor_id_fkey" FOREIGN KEY ("profesor_id") REFERENCES "profesores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "visas" ADD CONSTRAINT "visas_pasaporte_id_fkey" FOREIGN KEY ("pasaporte_id") REFERENCES "pasaportes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_profesor_id_fkey" FOREIGN KEY ("profesor_id") REFERENCES "profesores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_pais_id_fkey" FOREIGN KEY ("pais_id") REFERENCES "paises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "prorrogas" ADD CONSTRAINT "prorrogas_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contratos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "actas_extranjeria" ADD CONSTRAINT "actas_extranjeria_profesor_id_fkey" FOREIGN KEY ("profesor_id") REFERENCES "profesores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "actas_extranjeria" ADD CONSTRAINT "actas_extranjeria_pais_destino_id_fkey" FOREIGN KEY ("pais_destino_id") REFERENCES "paises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
