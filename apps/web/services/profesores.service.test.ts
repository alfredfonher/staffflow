import { buildProfesorAddress, profesoresService } from "./profesores.service";
import { api } from "./api";
import { Profesor } from "@/types";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    upload: jest.fn(),
    download: jest.fn(),
  },
}));

describe("profesoresService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // getAll()
  // ============================================
  describe("getAll", () => {
    const mockResponse = {
      data: [
        {
          id: "1",
          ci: "12345678901",
          nombre: "Juan",
          apellidos: "Pérez García",
          edad: 35,
          sexo: "MASCULINO",
          estadoCivil: "CASADO",
          cantidadHijos: 2,
          anosExperiencia: 10,
          nivelIngles: "AVANZADO",
          estadoPotencial: "ACTIVO",
          provinciaId: "prov-1",
          municipioId: "mun-1",
          createdAt: "2024-01-01T00:00:00Z",
          updatedAt: "2024-01-01T00:00:00Z",
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    };

    it("should fetch all profesores without filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await profesoresService.getAll();

      expect(api.get).toHaveBeenCalledWith("/profesores");
      expect(result).toEqual(mockResponse);
    });

    it("should construct query params with all filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = {
        page: 2,
        limit: 20,
        search: "Juan",
        provinciaId: "prov-1",
        estadoPotencial: "ACTIVO",
      };

      await profesoresService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith(
        "/profesores?page=2&limit=20&search=Juan&provinciaId=prov-1&estadoPotencial=ACTIVO",
      );
    });

    it("should ignore undefined filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = { page: 1, search: undefined };

      await profesoresService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith("/profesores?page=1");
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      const result = await profesoresService.getAll();

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(profesoresService.getAll()).rejects.toThrow("Network error");
    });
  });

  // ============================================
  // getById()
  // ============================================
  describe("getById", () => {
    const mockProfesor: Profesor = {
      id: "1",
      ci: "12345678901",
      nombre: "Juan",
      apellidos: "Pérez García",
      edad: 35,
      sexo: "MASCULINO",
      estadoCivil: "CASADO",
      cantidadHijos: 2,
      anosExperiencia: 10,
      nivelIngles: "AVANZADO",
      estadoPotencial: "ACTIVO",
      provinciaId: "prov-1",
      municipioId: "mun-1",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    };

    it("should fetch a single profesor by id", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockProfesor);

      const result = await profesoresService.getById("1");

      expect(api.get).toHaveBeenCalledWith("/profesores/1");
      expect(result).toEqual(mockProfesor);
    });

    it("should handle 404 error", async () => {
      const error = new Error("Profesor no encontrado");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(profesoresService.getById("999")).rejects.toThrow(
        "Profesor no encontrado",
      );
    });
  });

  // ============================================
  // create()
  // ============================================
  describe("create", () => {
    const createData = {
      ci: "12345678901",
      nombre: "Juan",
      apellidos: "Pérez García",
      edad: 35,
      sexo: "MASCULINO",
    };

    const mockCreatedProfesor: Profesor = {
      id: "1",
      ...createData,
      estadoCivil: "SOLTERO",
      cantidadHijos: 0,
      anosExperiencia: 0,
      nivelIngles: "BASICO",
      estadoPotencial: "EN_PROCESO",
      provinciaId: "",
      municipioId: "",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    };

    it("should create a new profesor", async () => {
      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      const result = await profesoresService.create(createData);

      expect(api.post).toHaveBeenCalledWith("/profesores", createData);
      expect(result).toEqual(mockCreatedProfesor);
    });

    it("should clean empty string fields before sending", async () => {
      const dataWithEmptyStrings = {
        ...createData,
        colorPiel: "",
        colorOjos: "",
        calle: "",
      };

      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create(dataWithEmptyStrings);

      // Verificar que se llamó con los datos limpios (sin campos vacíos)
      expect(api.post).toHaveBeenCalledWith("/profesores", createData);
    });

    it("should clean zero values for numeric fields", async () => {
      const dataWithZeros = {
        ...createData,
        estatura: 0,
        peso: 0,
        anoGraduado: 0,
        notaPromedio: 0,
      };

      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create(dataWithZeros);

      const callData = (api.post as jest.Mock).mock.calls[0][1];
      expect(callData.estatura).toBeUndefined();
      expect(callData.peso).toBeUndefined();
      expect(callData.anoGraduado).toBeUndefined();
      expect(callData.notaPromedio).toBeUndefined();
    });

    it("should clean all empty optional fields", async () => {
      const dataWithAllEmpty = {
        ...createData,
        colorPiel: "",
        colorOjos: "",
        colorPelo: "",
        senasParticulares: "",
        centroGraduacion: "",
        observaciones: "",
        nombrePadre: "",
        nombreMadre: "",
        conyuge: "",
        accionColaboracion: "",
        familiarAvisoNombre: "",
        familiarAvisoTelefono: "",
      };

      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create(dataWithAllEmpty);

      const callData = (api.post as jest.Mock).mock.calls[0][1];
      expect(callData.colorPiel).toBeUndefined();
      expect(callData.colorOjos).toBeUndefined();
      expect(callData.colorPelo).toBeUndefined();
      expect(callData.senasParticulares).toBeUndefined();
      expect(callData.centroGraduacion).toBeUndefined();
      expect(callData.observaciones).toBeUndefined();
      expect(callData.nombrePadre).toBeUndefined();
      expect(callData.nombreMadre).toBeUndefined();
      expect(callData.conyuge).toBeUndefined();
      expect(callData.accionColaboracion).toBeUndefined();
      expect(callData.familiarAvisoNombre).toBeUndefined();
      expect(callData.familiarAvisoTelefono).toBeUndefined();
    });

    it("should clean all empty X-22 address fields", async () => {
      const dataWithEmptyAddress = {
        ...createData,
        calle: "",
        numero: "",
        entreCalles: "",
        apto: "",
        localidad: "",
        cpa: "",
        finca: "",
        circunscripcion: "",
        carretera: "",
        km: "",
        ciudadEnElExtranjero: "",
      };

      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create(dataWithEmptyAddress);

      const callData = (api.post as jest.Mock).mock.calls[0][1];
      expect(callData.calle).toBeUndefined();
      expect(callData.numero).toBeUndefined();
      expect(callData.entreCalles).toBeUndefined();
      expect(callData.apto).toBeUndefined();
      expect(callData.localidad).toBeUndefined();
      expect(callData.cpa).toBeUndefined();
      expect(callData.finca).toBeUndefined();
      expect(callData.circunscripcion).toBeUndefined();
      expect(callData.carretera).toBeUndefined();
      expect(callData.km).toBeUndefined();
      expect(callData.ciudadEnElExtranjero).toBeUndefined();
    });

    it("should derive direccion from X-22 address fields before creating", async () => {
      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create({
        ...createData,
        direccion: "Manual address",
        calle: "23",
        numero: "123",
        entreCalles: "A y B",
        apto: "5B",
        localidad: "Vedado",
        ciudadEnElExtranjero: "Madrid",
      });

      const callData = (api.post as jest.Mock).mock.calls[0][1];
      expect(callData.direccion).toBe(
        "23 No. 123, entre A y B, apto/local 5B, Vedado, Madrid",
      );
    });

    it("should keep manual direccion when X-22 address fields are empty", async () => {
      (api.post as jest.Mock).mockResolvedValue(mockCreatedProfesor);

      await profesoresService.create({
        ...createData,
        direccion: "Manual address",
        calle: "",
        numero: "",
      });

      const callData = (api.post as jest.Mock).mock.calls[0][1];
      expect(callData.direccion).toBe("Manual address");
    });

    it("should handle validation errors", async () => {
      const error = new Error("El CI ya está registrado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(profesoresService.create(createData)).rejects.toThrow(
        "El CI ya está registrado",
      );
    });
  });

  // ============================================
  // update()
  // ============================================
  describe("update", () => {
    const updateData = {
      ci: "12345678901",
      nombre: "Juan Carlos",
      apellidos: "Pérez García",
    };

    it("should update an existing profesor", async () => {
      const mockUpdatedProfesor: Profesor = {
        id: "1",
        ci: "12345678901",
        nombre: "Juan Carlos",
        apellidos: "Pérez García",
        edad: 35,
        sexo: "MASCULINO",
        estadoCivil: "CASADO",
        cantidadHijos: 2,
        anosExperiencia: 10,
        nivelIngles: "AVANZADO",
        estadoPotencial: "ACTIVO",
        provinciaId: "prov-1",
        municipioId: "mun-1",
        createdAt: "2024-01-01T00:00:00Z",
        updatedAt: "2024-01-15T00:00:00Z",
      };
      (api.put as jest.Mock).mockResolvedValue(mockUpdatedProfesor);

      const result = await profesoresService.update("1", updateData);

      expect(api.put).toHaveBeenCalledWith("/profesores/1", updateData);
      expect(result).toEqual(mockUpdatedProfesor);
    });

    it("should derive direccion from X-22 address fields before updating", async () => {
      const mockUpdatedProfesor = { id: "1", ...updateData } as Profesor;
      (api.put as jest.Mock).mockResolvedValue(mockUpdatedProfesor);

      await profesoresService.update("1", {
        ...updateData,
        carretera: "Carretera Central",
        km: "5",
        localidad: "Cotorro",
      });

      const callData = (api.put as jest.Mock).mock.calls[0][1];
      expect(callData.direccion).toBe("Carretera Central, km 5, Cotorro");
    });

    it("should handle 404 when profesor not found", async () => {
      const error = new Error("Profesor no encontrado");
      (api.put as jest.Mock).mockRejectedValue(error);

      await expect(profesoresService.update("999", updateData)).rejects.toThrow(
        "Profesor no encontrado",
      );
    });
  });

  describe("buildProfesorAddress", () => {
    it("should return undefined when no address data is available", () => {
      expect(buildProfesorAddress({})).toBeUndefined();
    });
  });

  // ============================================
  // delete()
  // ============================================
  describe("delete", () => {
    it("should delete a profesor", async () => {
      (api.delete as jest.Mock).mockResolvedValue(undefined);

      await profesoresService.delete("1");

      expect(api.delete).toHaveBeenCalledWith("/profesores/1");
    });

    it("should handle 404 when profesor not found", async () => {
      const error = new Error("Profesor no encontrado");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(profesoresService.delete("999")).rejects.toThrow(
        "Profesor no encontrado",
      );
    });
  });

  // ============================================
  // importarExcel()
  // ============================================
  describe("importarExcel", () => {
    it("should upload excel file", async () => {
      const mockFile = new File(["content"], "test.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const mockResponse = {
        creados: 10,
        actualizados: 5,
        errores: [],
      };
      (api.upload as jest.Mock).mockResolvedValue(mockResponse);

      const result = await profesoresService.importarExcel(mockFile);

      expect(api.upload).toHaveBeenCalledWith(
        "/profesores/importar-excel",
        expect.any(FormData),
      );
      expect(result).toEqual(mockResponse);
    });

    it("should handle import errors", async () => {
      const mockFile = new File(["content"], "test.xlsx");
      const mockResponse = {
        creados: 0,
        actualizados: 0,
        errores: [
          { fila: 2, error: "CI inválido" },
          { fila: 5, error: "Nombre requerido" },
        ],
      };
      (api.upload as jest.Mock).mockResolvedValue(mockResponse);

      const result = await profesoresService.importarExcel(mockFile);

      expect(result.errores).toHaveLength(2);
    });
  });

  // ============================================
  // exportarExcel()
  // ============================================
  describe("exportarExcel", () => {
    it("should download excel file", async () => {
      const mockBlob = new Blob(["excel content"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      const result = await profesoresService.exportarExcel();

      expect(api.download).toHaveBeenCalledWith("/profesores/exportar/excel");
      expect(result).toBeInstanceOf(Blob);
    });

    it("should include filters in download", async () => {
      const mockBlob = new Blob(["excel content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await profesoresService.exportarExcel({
        search: "Juan",
        estadoPotencial: "ACTIVO",
      });

      expect(api.download).toHaveBeenCalledWith(
        "/profesores/exportar/excel?search=Juan&estadoPotencial=ACTIVO",
      );
    });
  });

  // ============================================
  // generarReportePdf()
  // ============================================
  describe("generarReportePdf", () => {
    it("should download PDF report", async () => {
      const mockBlob = new Blob(["PDF content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      const result = await profesoresService.generarReportePdf();

      expect(api.download).toHaveBeenCalledWith("/profesores/reporte/pdf");
      expect(result).toBeInstanceOf(Blob);
    });

    it("should include filters in PDF report", async () => {
      const mockBlob = new Blob(["PDF content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await profesoresService.generarReportePdf({
        provinciaId: "prov-1",
      });

      expect(api.download).toHaveBeenCalledWith(
        "/profesores/reporte/pdf?provinciaId=prov-1",
      );
    });

    it("should include all filters in PDF report", async () => {
      const mockBlob = new Blob(["PDF content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await profesoresService.generarReportePdf({
        search: "Juan",
        provinciaId: "prov-1",
        estadoPotencial: "ACTIVO",
      });

      expect(api.download).toHaveBeenCalledWith(
        "/profesores/reporte/pdf?search=Juan&provinciaId=prov-1&estadoPotencial=ACTIVO",
      );
    });
  });
});
