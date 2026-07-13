// @ts-ignore - PrismaClient path resolution differs between tsc and ts-node
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const provinciasData = [
  { codigo: "01", nombre: "PINAR DEL RIO" },
  { codigo: "02", nombre: "ARTEMISA" },
  { codigo: "03", nombre: "LA HABANA" },
  { codigo: "04", nombre: "MAYABEQUE" },
  { codigo: "05", nombre: "MATANZAS" },
  { codigo: "06", nombre: "CIENFUEGOS" },
  { codigo: "07", nombre: "VILLA CLARA" },
  { codigo: "08", nombre: "SANCTI SPIRITUS" },
  { codigo: "09", nombre: "CIEGO DE AVILA" },
  { codigo: "10", nombre: "CAMAGUEY" },
  { codigo: "11", nombre: "LAS TUNAS" },
  { codigo: "12", nombre: "HOLGUIN" },
  { codigo: "13", nombre: "GRANMA" },
  { codigo: "14", nombre: "SANTIAGO DE CUBA" },
  { codigo: "15", nombre: "GUANTANAMO" },
  { codigo: "16", nombre: "ISLA DE LA JUVENTUD" },
];

const municipiosData: Record<string, string[]> = {
  "01": [
    "PINAR DEL RIO",
    "SAN LUIS",
    "SAN JUAN Y MARTINEZ",
    "GUANE",
    "MANTUA",
    "LOS PALACIOS",
    "CONSOLACION DEL SUR",
    "LA PALMA",
    "VIÑALES",
    "SANDINO",
    "MINAS DE MATAHAMBRE",
    "GUANAHACABIBES",
  ],
  "02": [
    "ARTEMISA",
    "BAUTA",
    "GUANAJAY",
    "CAIMITO",
    "GUIRA DE MELENA",
    "ALQUIZAR",
    "SAN ANTONIO DE LOS BAÑOS",
    "MARIEL",
    "SAN CRISTOBAL",
    "CANDELARIA",
    "SANTA CRUZ DEL NORTE",
    "PLAYA BARACOA",
  ],
  "03": [
    "PLAZA DE LA REVOLUCION",
    "LA HABANA VIEJA",
    "CENTRO HABANA",
    "LA HABANA DEL ESTE",
    "GUANABACOA",
    "REGLA",
    "LA HABANA DEL CERRO",
    "PLAYA",
    "MARIANAO",
    "LA LISA",
    "BOYEROS",
    "ARROYO NARANJO",
    "10 DE OCTUBRE",
    "SAN MIGUEL DEL PADRON",
    "COTORRO",
  ],
  "04": [
    "SAN JOSE DE LAS LAJAS",
    "NUEVA PAZ",
    "SANTA CRUZ DEL SUR",
    "JARUCO",
    "MADRUGA",
    "MELENA DEL SUR",
    "GUINES",
    "QUIVICAN",
    "BATAABANO",
    "BEJUCAL",
    "SAN NICOLAS DE BARI",
  ],
  "05": [
    "MATANZAS",
    "CARDENAS",
    "VARADERO",
    "COLON",
    "JAGUEY GRANDE",
    "JOVELLANOS",
    "PEDRO BETANCOURT",
    "PERICO",
    "UNION DE REYES",
    "CALIMETE",
    "CIENAGA DE ZAPATA",
    "LIMONAR",
    "LOS ARABOS",
    "MARTI",
  ],
  "06": [
    "CIENFUEGOS",
    "AGUADA DE PASAJEROS",
    "ABREUS",
    "CUMANAYAGUA",
    "RODAS",
    "CRUCES",
    "PALMIRA",
    "LAJITAS",
    "PURISIMA",
  ],
  "07": [
    "SANTA CLARA",
    "SAGUA LA GRANDE",
    "MANICARAGUA",
    "REMEDIOS",
    "CAMAJUANI",
    "CAIBARIEN",
    "PLACETAS",
    "RANCHUELO",
    "SANTO DOMINGO",
    "CIFUENTES",
    "ENCRUCIJADA",
    "QUEMADO DE GUINES",
  ],
  "08": [
    "SANCTI SPIRITUS",
    "TRINIDAD",
    "CABAIGUAN",
    "YAGUAJAY",
    "JATIBONICO",
    "TAGUASCO",
    "FOMENTO",
    "LA SIERPE",
    "CEPEDA",
  ],
  "09": [
    "CIEGO DE AVILA",
    "MORON",
    "CHAMBAS",
    "CIRO REDONDO",
    "MAJAGUA",
    "VENEZUELA",
    "BOLIVIA",
    "PRIMERO DE ENERO",
    "BARAGUA",
  ],
  "10": [
    "CAMAGUEY",
    "FLORIDA",
    "GUAIMARO",
    "VERTIENTES",
    "MINAS",
    "NUEVITAS",
    "SIBANICU",
    "SANTA CRUZ DEL SUR",
    "JIMAGUAYU",
    "ESMERALDA",
    "SIERRA DE CUBITAS",
  ],
  "11": [
    "LAS TUNAS",
    "PUERTO PADRE",
    "MANATI",
    "COLOMBIA",
    "AMANCIO",
    "MAJIBACOA",
    "JOBABO",
    "GUAIMARO",
  ],
  "12": [
    "HOLGUIN",
    "GUARDALAVACA",
    "BAES",
    "BANES",
    "RAFAEL FREYRE",
    "BAGUANOS",
    "CACOCUM",
    "CALIXTO GARCIA",
    "COLUMBUS",
    "FRANK PAIS",
    "GIBARA",
    "JIGUANI",
    "MAYARI",
    "MOA",
    "SAGUA DE TANAMO",
    "URBANO NORIS",
  ],
  "13": [
    "BAYAMO",
    "MANZANILLO",
    "CAMPECHUELA",
    "MEDIA LUNA",
    "NAIRO BI",
    "JIGUANI",
    "GUISA",
    "BARTOLOME MASO",
    "BUEY ARRIBA",
    "YARA",
    "RIO CAUTO",
    "CAUTO CRISTO",
    "PILON",
  ],
  "14": [
    "SANTIAGO DE CUBA",
    "PALMA SORIANO",
    "CONTRAMAESTRE",
    "SAN LUIS",
    "TERCER FRENTE",
    "GUAMA",
    "SEGUNDO FRENTE",
    "SONGO-LA MAYA",
    "MELLA",
    "MONTE CRISTO",
    "CRUCE DE LOS BANOS",
  ],
  "15": [
    "GUANTANAMO",
    "BARACOA",
    "IMIAS",
    "YATERAS",
    "EL SALVADOR",
    "MAISI",
    "NICETO PEREZ",
    "SAN ANTONIO DEL SUR",
    "MANUEL TAMES",
  ],
  "16": ["NUEVA GERONA", "SANTA FE"],
};

const paisesData = [
  { codigo: "CU", nombre: "CUBA", nombreEs: "CUBA" },
  { codigo: "VE", nombre: "VENEZUELA", nombreEs: "VENEZUELA" },
  { codigo: "BO", nombre: "BOLIVIA", nombreEs: "BOLIVIA" },
  { codigo: "RU", nombre: "RUSIA", nombreEs: "RUSIA" },
  { codigo: "CN", nombre: "CHINA", nombreEs: "CHINA" },
  { codigo: "BR", nombre: "BRASIL", nombreEs: "BRASIL" },
  { codigo: "MX", nombre: "MEXICO", nombreEs: "MEXICO" },
  { codigo: "CO", nombre: "COLOMBIA", nombreEs: "COLOMBIA" },
  { codigo: "EC", nombre: "ECUADOR", nombreEs: "ECUADOR" },
  { codigo: "PE", nombre: "PERU", nombreEs: "PERU" },
  { codigo: "AR", nombre: "ARGENTINA", nombreEs: "ARGENTINA" },
  { codigo: "CL", nombre: "CHILE", nombreEs: "CHILE" },
  { codigo: "UY", nombre: "URUGUAY", nombreEs: "URUGUAY" },
  { codigo: "PA", nombre: "PANAMA", nombreEs: "PANAMA" },
  { codigo: "CR", nombre: "COSTA RICA", nombreEs: "COSTA RICA" },
  { codigo: "NI", nombre: "NICARAGUA", nombreEs: "NICARAGUA" },
  { codigo: "HN", nombre: "HONDURAS", nombreEs: "HONDURAS" },
  { codigo: "SV", nombre: "EL SALVADOR", nombreEs: "EL SALVADOR" },
  { codigo: "GT", nombre: "GUATEMALA", nombreEs: "GUATEMALA" },
  {
    codigo: "DO",
    nombre: "REPUBLICA DOMINICANA",
    nombreEs: "REPUBLICA DOMINICANA",
  },
  { codigo: "HT", nombre: "HAITI", nombreEs: "HAITI" },
  { codigo: "GQ", nombre: "GUINEA ECUATORIAL", nombreEs: "GUINEA ECUATORIAL" },
  { codigo: "MZ", nombre: "MOZAMBIQUE", nombreEs: "MOZAMBIQUE" },
  { codigo: "AO", nombre: "ANGOLA", nombreEs: "ANGOLA" },
  { codigo: "ET", nombre: "ETIOPIA", nombreEs: "ETIOPIA" },
  { codigo: "NA", nombre: "NAMIBIA", nombreEs: "NAMIBIA" },
  { codigo: "BW", nombre: "BOTSWANA", nombreEs: "BOTSWANA" },
  { codigo: "VN", nombre: "VIETNAM", nombreEs: "VIETNAM" },
  { codigo: "KP", nombre: "COREA DEL NORTE", nombreEs: "COREA DEL NORTE" },
  { codigo: "SY", nombre: "SIRIA", nombreEs: "SIRIA" },
  { codigo: "LB", nombre: "LIBANO", nombreEs: "LIBANO" },
  { codigo: "PS", nombre: "PALESTINA", nombreEs: "PALESTINA" },
  { codigo: "EH", nombre: "SAHARA OCCIDENTAL", nombreEs: "SAHARA OCCIDENTAL" },
];

const cargosData = [
  { codigo: "PROFESOR", nombre: "PROFESOR" },
  {
    codigo: "SUBDIRECTOR_DE_TRABAJO_PRODUCTIVO",
    nombre: "SUBDIRECTOR DE TRABAJO PRODUCTIVO",
  },
  { codigo: "DIRECTOR", nombre: "DIRECTOR" },
  { codigo: "SUBDIRECTOR_DOCENTE", nombre: "SUBDIRECTOR DOCENTE" },
  { codigo: "JEFE_DE_DEPARTAMENTO", nombre: "JEFE DE DEPARTAMENTO" },
  { codigo: "METODOLOGO", nombre: "METODÓLOGO" },
  { codigo: "INSTRUCTOR", nombre: "INSTRUCTOR" },
  { codigo: "MAESTRO", nombre: "MAESTRO" },
  { codigo: "DOCENTE", nombre: "DOCENTE" },
];

const especialidadesData = [
  { codigo: "MATEMATICA", nombre: "MATEMÁTICA" },
  { codigo: "ESPANOL_LITERATURA", nombre: "ESPAÑOL-LITERATURA" },
  { codigo: "HISTORIA", nombre: "HISTORIA" },
  { codigo: "FISICA", nombre: "FÍSICA" },
  { codigo: "QUIMICA", nombre: "QUÍMICA" },
  { codigo: "BIOLOGIA", nombre: "BIOLOGÍA" },
  { codigo: "INFORMATICA", nombre: "INFORMÁTICA" },
  { codigo: "MECANICA", nombre: "MECÁNICA" },
  { codigo: "ELECTRICIDAD", nombre: "ELECTRICIDAD" },
  { codigo: "ECONOMIA", nombre: "ECONOMÍA" },
  { codigo: "INGLES", nombre: "INGLÉS" },
  { codigo: "EDUCACION_PRIMARIA", nombre: "EDUCACIÓN PRIMARIA" },
];

const categoriasDocentesData = [
  { codigo: "INSTRUCTOR", nombre: "INSTRUCTOR" },
  { codigo: "ASISTENTE", nombre: "ASISTENTE" },
  { codigo: "AUXILIAR", nombre: "AUXILIAR" },
  { codigo: "TITULAR", nombre: "TITULAR" },
  { codigo: "MASTER", nombre: "MÁSTER" },
  { codigo: "DOCTOR", nombre: "DOCTOR" },
];

async function seedProvincias() {
  for (const provincia of provinciasData) {
    await prisma.provincia.upsert({
      where: { codigo: provincia.codigo },
      update: { nombre: provincia.nombre, activo: true },
      create: { ...provincia, activo: true },
    });
  }
}

async function seedMunicipios() {
  for (const provinciaData of provinciasData) {
    const provincia = await prisma.provincia.findUnique({
      where: { codigo: provinciaData.codigo },
    });

    if (!provincia) {
      throw new Error(
        `Province ${provinciaData.codigo} was not found after upsert.`,
      );
    }

    const municipios = municipiosData[provinciaData.codigo] || [];
    for (let i = 0; i < municipios.length; i++) {
      const codigo = `${provinciaData.codigo}${String(i + 1).padStart(2, "0")}`;
      await prisma.municipio.upsert({
        where: { codigo_provinciaId: { codigo, provinciaId: provincia.id } },
        update: { nombre: municipios[i], activo: true },
        create: {
          codigo,
          nombre: municipios[i],
          provinciaId: provincia.id,
          activo: true,
        },
      });
    }
  }
}

async function seedPaises() {
  for (const pais of paisesData) {
    await prisma.pais.upsert({
      where: { codigo: pais.codigo },
      update: { nombre: pais.nombre, nombreEs: pais.nombreEs, activo: true },
      create: { ...pais, activo: true },
    });
  }
}

async function seedCargos() {
  for (const cargo of cargosData) {
    await prisma.cargo.upsert({
      where: { codigo: cargo.codigo },
      update: { nombre: cargo.nombre, activo: true },
      create: { ...cargo, activo: true },
    });
  }
}

async function seedEspecialidades() {
  for (const especialidad of especialidadesData) {
    await prisma.especialidad.upsert({
      where: { codigo: especialidad.codigo },
      update: { nombre: especialidad.nombre, activo: true },
      create: { ...especialidad, activo: true },
    });
  }
}

async function seedCategoriasDocentes() {
  for (const categoria of categoriasDocentesData) {
    await prisma.categoriaDocente.upsert({
      where: { codigo: categoria.codigo },
      update: { nombre: categoria.nombre, activo: true },
      create: { ...categoria, activo: true },
    });
  }
}

async function main() {
  console.log("🌱 Starting non-destructive catalog seed...");

  await seedProvincias();
  await seedMunicipios();
  await seedPaises();
  await seedCargos();
  await seedEspecialidades();
  await seedCategoriasDocentes();

  const [provincias, municipios, paises, cargos, especialidades, categorias] =
    await Promise.all([
      prisma.provincia.count(),
      prisma.municipio.count(),
      prisma.pais.count(),
      prisma.cargo.count(),
      prisma.especialidad.count(),
      prisma.categoriaDocente.count(),
    ]);

  console.log("✅ Catalog seed complete:", {
    provincias,
    municipios,
    paises,
    cargos,
    especialidades,
    categoriasDocentes: categorias,
  });
}

main()
  .catch((error) => {
    console.error("❌ Catalog seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
