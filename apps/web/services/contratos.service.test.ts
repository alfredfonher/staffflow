import { contratosService } from "./contratos.service";
import { api } from "./api";
import { Contrato } from "@/types";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    download: jest.fn(),
  },
}));

describe("contratosService", () => {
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
          numeroConsecutivo: 1,
          ano: 2024,
          profesorId: "prof-1",
          paisId: "pais-1",
          fechaInicio: "2024-01-01",
          fechaFin: "2024-12-31",
          funcion: "Profesor",
          centroTrabajo: "Universidad",
          moneda: "USD",
          estado: "ACTIVO",
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    };

    it("should fetch all contratos without filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await contratosService.getAll();

      expect(api.get).toHaveBeenCalledWith("/contratos");
      expect(result).toEqual(mockResponse);
    });

    it("should construct query params with all filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = {
        page: 2,
        limit: 20,
        profesorId: "prof-1",
        paisId: "pais-1",
        estado: "ACTIVO",
        ano: 2024,
      };

      await contratosService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith(
        "/contratos?page=2&limit=20&profesorId=prof-1&paisId=pais-1&estado=ACTIVO&ano=2024",
      );
    });

    it("should ignore undefined filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = { page: 1, profesorId: undefined };

      await contratosService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith("/contratos?page=1");
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      const result = await contratosService.getAll();

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.getAll()).rejects.toThrow("Network error");
    });
  });

  // ============================================
  // getById()
  // ============================================
  describe("getById", () => {
    const mockContrato: Contrato = {
      id: "1",
      numeroConsecutivo: 1,
      ano: 2024,
      profesorId: "prof-1",
      paisId: "pais-1",
      fechaInicio: "2024-01-01",
      fechaFin: "2024-12-31",
      funcion: "Profesor",
      centroTrabajo: "Universidad",
      moneda: "USD",
      estado: "ACTIVO",
      createdAt: "2024-01-01T00:00:00Z",
    };

    it("should fetch a single contrato by id", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockContrato);

      const result = await contratosService.getById("1");

      expect(api.get).toHaveBeenCalledWith("/contratos/1");
      expect(result).toEqual(mockContrato);
    });

    it("should handle 404 error", async () => {
      const error = new Error("Contrato no encontrado");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.getById("999")).rejects.toThrow(
        "Contrato no encontrado",
      );
    });
  });

  // ============================================
  // create()
  // ============================================
  describe("create", () => {
    const createData = {
      profesorId: "prof-1",
      paisId: "pais-1",
      fechaInicio: "2024-01-01",
      fechaFin: "2024-12-31",
      funcion: "Profesor de Matemática",
      centroTrabajo: "Universidad de La Habana",
    };

    const mockCreatedContrato: Contrato = {
      id: "1",
      numeroConsecutivo: 1,
      ano: 2024,
      ...createData,
      moneda: "USD",
      estado: "ACTIVO",
      createdAt: "2024-01-01T00:00:00Z",
    };

    it("should create a new contrato", async () => {
      (api.post as jest.Mock).mockResolvedValue(mockCreatedContrato);

      const result = await contratosService.create(createData);

      expect(api.post).toHaveBeenCalledWith("/contratos", createData);
      expect(result).toEqual(mockCreatedContrato);
    });

    it("should handle validation errors", async () => {
      const error = new Error("La fecha de fin debe ser posterior a la de inicio");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.create(createData)).rejects.toThrow(
        "La fecha de fin debe ser posterior a la de inicio",
      );
    });

    it("should handle profesor not found", async () => {
      const error = new Error("Profesor no encontrado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.create(createData)).rejects.toThrow(
        "Profesor no encontrado",
      );
    });
  });

  // ============================================
  // update()
  // ============================================
  describe("update", () => {
    const updateData = {
      profesorId: "prof-1",
      paisId: "pais-1",
      fechaInicio: "2024-01-01",
      fechaFin: "2025-06-30",
      funcion: "Profesor Avanzado",
      centroTrabajo: "Universidad de La Habana",
    };

    it("should update an existing contrato", async () => {
      const mockUpdatedContrato: Contrato = {
        id: "1",
        numeroConsecutivo: 1,
        ano: 2024,
        ...updateData,
        moneda: "USD",
        estado: "ACTIVO",
        createdAt: "2024-01-01T00:00:00Z",
      };
      (api.put as jest.Mock).mockResolvedValue(mockUpdatedContrato);

      const result = await contratosService.update("1", updateData);

      expect(api.put).toHaveBeenCalledWith("/contratos/1", updateData);
      expect(result).toEqual(mockUpdatedContrato);
    });

    it("should handle contrato not found", async () => {
      const error = new Error("Contrato no encontrado");
      (api.put as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.update("999", updateData)).rejects.toThrow(
        "Contrato no encontrado",
      );
    });
  });

  // ============================================
  // delete()
  // ============================================
  describe("delete", () => {
    it("should delete a contrato", async () => {
      (api.delete as jest.Mock).mockResolvedValue(undefined);

      await contratosService.delete("1");

      expect(api.delete).toHaveBeenCalledWith("/contratos/1");
    });

    it("should handle delete error", async () => {
      const error = new Error("No se puede eliminar un contrato con prórrogas");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.delete("1")).rejects.toThrow(
        "No se puede eliminar un contrato con prórrogas",
      );
    });
  });

  // ============================================
  // cerrar()
  // ============================================
  describe("cerrar", () => {
    const cerrarData = {
      fechaCierre: "2024-06-30",
      motivoCierre: "Finalización anticipada por solicitud del profesor",
    };

    it("should close a contrato", async () => {
      const mockClosedContrato: Contrato = {
        id: "1",
        numeroConsecutivo: 1,
        ano: 2024,
        profesorId: "prof-1",
        paisId: "pais-1",
        fechaInicio: "2024-01-01",
        fechaFin: "2024-12-31",
        funcion: "Profesor",
        centroTrabajo: "Universidad",
        moneda: "USD",
        estado: "CERRADO",
        fechaCierre: "2024-06-30",
        motivoCierre: "Finalización anticipada",
        createdAt: "2024-01-01T00:00:00Z",
      };
      (api.post as jest.Mock).mockResolvedValue(mockClosedContrato);

      const result = await contratosService.cerrar("1", cerrarData);

      expect(api.post).toHaveBeenCalledWith("/contratos/1/cerrar", cerrarData);
      expect(result.estado).toBe("CERRADO");
    });

    it("should handle already closed contrato", async () => {
      const error = new Error("El contrato ya está cerrado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(contratosService.cerrar("1", cerrarData)).rejects.toThrow(
        "El contrato ya está cerrado",
      );
    });
  });

  // ============================================
  // exportarExcel()
  // ============================================
  describe("exportarExcel", () => {
    it("should download excel file", async () => {
      const mockBlob = new Blob(["excel content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      const result = await contratosService.exportarExcel();

      expect(api.download).toHaveBeenCalledWith("/contratos/exportar/excel");
      expect(result).toBeInstanceOf(Blob);
    });

    it("should include filters in download", async () => {
      const mockBlob = new Blob(["excel content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await contratosService.exportarExcel({
        estado: "ACTIVO",
      });

      expect(api.download).toHaveBeenCalledWith(
        "/contratos/exportar/excel?estado=ACTIVO",
      );
    });

    it("should include all filters in download", async () => {
      const mockBlob = new Blob(["excel content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await contratosService.exportarExcel({
        profesorId: "prof-1",
        paisId: "pais-1",
        estado: "ACTIVO",
        ano: 2024,
      });

      expect(api.download).toHaveBeenCalledWith(
        "/contratos/exportar/excel?profesorId=prof-1&paisId=pais-1&estado=ACTIVO&ano=2024",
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

      const result = await contratosService.generarReportePdf();

      expect(api.download).toHaveBeenCalledWith("/contratos/reporte/pdf");
      expect(result).toBeInstanceOf(Blob);
    });

    it("should include filters in PDF report", async () => {
      const mockBlob = new Blob(["PDF content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await contratosService.generarReportePdf({
        profesorId: "prof-1",
      });

      expect(api.download).toHaveBeenCalledWith(
        "/contratos/reporte/pdf?profesorId=prof-1",
      );
    });

    it("should include all filters in PDF report", async () => {
      const mockBlob = new Blob(["PDF content"]);
      (api.download as jest.Mock).mockResolvedValue(mockBlob);

      await contratosService.generarReportePdf({
        profesorId: "prof-1",
        paisId: "pais-1",
        estado: "CERRADO",
        ano: 2023,
      });

      expect(api.download).toHaveBeenCalledWith(
        "/contratos/reporte/pdf?profesorId=prof-1&paisId=pais-1&estado=CERRADO&ano=2023",
      );
    });
  });
});
