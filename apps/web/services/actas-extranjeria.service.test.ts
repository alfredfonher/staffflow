import { actasExtranjeriaService } from "./actas-extranjeria.service";
import { api } from "./api";
import { ActaExtranjeria } from "@/types";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe("actasExtranjeriaService", () => {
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
          numeroActa: "001",
          ano: 2024,
          profesorId: "prof-1",
          fechaActa: "2024-01-15",
          funcion: "Profesor",
          paisDestinoId: "pais-1",
          createdAt: "2024-01-15T00:00:00Z",
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    };

    it("should fetch all actas without filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await actasExtranjeriaService.getAll();

      expect(api.get).toHaveBeenCalledWith("/actas-extranjeria?");
      expect(result).toEqual(mockResponse);
    });

    it("should construct query params with all filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = {
        search: "Juan",
        profesorId: "prof-1",
        ano: 2024,
        page: 1,
        limit: 10,
      };

      await actasExtranjeriaService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith(
        "/actas-extranjeria?search=Juan&profesorId=prof-1&ano=2024&page=1&limit=10",
      );
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      const result = await actasExtranjeriaService.getAll();

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(actasExtranjeriaService.getAll()).rejects.toThrow(
        "Network error",
      );
    });
  });

  // ============================================
  // getById()
  // ============================================
  describe("getById", () => {
    const mockActa = {
      id: "1",
      numeroActa: "001",
      ano: 2024,
      profesorId: "prof-1",
      fechaActa: "2024-01-15",
      funcion: "Profesor",
      paisDestinoId: "pais-1",
      profesor: {
        id: "prof-1",
        nombre: "Juan",
        apellidos: "Pérez",
        ci: "12345678901",
      },
      paisDestino: {
        id: "pais-1",
        nombre: "Mexico",
        nombreEs: "México",
      },
      createdAt: "2024-01-15T00:00:00Z",
    };

    it("should fetch a single acta by id", async () => {
      (api.get as jest.Mock).mockResolvedValue({ data: mockActa });

      const result = await actasExtranjeriaService.getById("1");

      expect(api.get).toHaveBeenCalledWith("/actas-extranjeria/1");
      expect(result).toEqual(mockActa);
    });

    it("should handle 404 error", async () => {
      const error = new Error("Acta no encontrada");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(actasExtranjeriaService.getById("999")).rejects.toThrow(
        "Acta no encontrada",
      );
    });
  });

  // ============================================
  // getNextNumeroActa()
  // ============================================
  describe("getNextNumeroActa", () => {
    it("should get next numero acta for current year", async () => {
      const mockResponse = { numeroActa: "042", ano: 2024 };
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await actasExtranjeriaService.getNextNumeroActa();

      expect(api.get).toHaveBeenCalledWith("/actas-extranjeria/proximo-numero");
      expect(result.numeroActa).toBe("042");
    });

    it("should get next numero acta for specified year", async () => {
      const mockResponse = { numeroActa: "015", ano: 2023 };
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await actasExtranjeriaService.getNextNumeroActa(2023);

      expect(api.get).toHaveBeenCalledWith(
        "/actas-extranjeria/proximo-numero?ano=2023",
      );
      expect(result.ano).toBe(2023);
    });
  });

  // ============================================
  // create()
  // ============================================
  describe("create", () => {
    const createData = {
      numeroActa: "043",
      ano: 2024,
      profesorId: "prof-1",
      fechaActa: "2024-02-01",
      funcion: "Profesor de Español",
      paisDestinoId: "pais-1",
    };

    const mockCreatedActa = {
      id: "1",
      ...createData,
      createdAt: "2024-02-01T00:00:00Z",
    };

    it("should create a new acta", async () => {
      (api.post as jest.Mock).mockResolvedValue({ data: mockCreatedActa });

      const result = await actasExtranjeriaService.create(createData);

      expect(api.post).toHaveBeenCalledWith("/actas-extranjeria", createData);
      expect(result).toEqual(mockCreatedActa);
    });

    it("should handle validation errors", async () => {
      const error = new Error("El número de acta ya existe");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(actasExtranjeriaService.create(createData)).rejects.toThrow(
        "El número de acta ya existe",
      );
    });

    it("should handle profesor not found", async () => {
      const error = new Error("Profesor no encontrado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(actasExtranjeriaService.create(createData)).rejects.toThrow(
        "Profesor no encontrado",
      );
    });
  });

  // ============================================
  // update()
  // ============================================
  describe("update", () => {
    const updateData = {
      numeroActa: "043",
      ano: 2024,
      profesorId: "prof-1",
      fechaActa: "2024-02-15",
      funcion: "Profesor de Literatura",
      paisDestinoId: "pais-2",
    };

    it("should update an existing acta", async () => {
      const mockUpdatedActa = {
        id: "1",
        ...updateData,
        updatedAt: "2024-02-10T00:00:00Z",
      };
      (api.put as jest.Mock).mockResolvedValue({ data: mockUpdatedActa });

      const result = await actasExtranjeriaService.update("1", updateData);

      expect(api.put).toHaveBeenCalledWith("/actas-extranjeria/1", updateData);
      expect(result).toEqual(mockUpdatedActa);
    });

    it("should handle acta not found", async () => {
      const error = new Error("Acta no encontrada");
      (api.put as jest.Mock).mockRejectedValue(error);

      await expect(
        actasExtranjeriaService.update("999", updateData),
      ).rejects.toThrow("Acta no encontrada");
    });
  });

  // ============================================
  // delete()
  // ============================================
  describe("delete", () => {
    it("should delete an acta", async () => {
      (api.delete as jest.Mock).mockResolvedValue(undefined);

      await actasExtranjeriaService.delete("1");

      expect(api.delete).toHaveBeenCalledWith("/actas-extranjeria/1");
    });

    it("should handle 404 when acta not found", async () => {
      const error = new Error("Acta no encontrada");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(actasExtranjeriaService.delete("999")).rejects.toThrow(
        "Acta no encontrada",
      );
    });
  });

  // ============================================
  // downloadPDF()
  // ============================================
  describe("downloadPDF", () => {
    it("should call API with correct endpoint", async () => {
      const mockBlob = new Blob(["PDF content"], { type: "application/pdf" });
      (api.get as jest.Mock).mockResolvedValue(mockBlob);

      // This will throw because window doesn't exist in node env,
      // but we can at least verify the API call was made correctly
      try {
        await actasExtranjeriaService.downloadPDF("1", "043", 2024);
      } catch (e) {
        // Expected in node environment
      }

      expect(api.get).toHaveBeenCalledWith("/actas-extranjeria/1/pdf");
    });

    it("should handle PDF generation error", async () => {
      const error = new Error("Error generando PDF");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(
        actasExtranjeriaService.downloadPDF("1", "043", 2024),
      ).rejects.toThrow("Error generando PDF");
    });
  });
});
