import { firmasAutorizadasService } from "./firmas-autorizadas.service";
import { api } from "./api";
import { FirmaAutorizada } from "@/types";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe("firmasAutorizadasService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockFirma: FirmaAutorizada = {
    id: "1",
    nombre: "Juan",
    apellidos: "Pérez García",
    cargo: "Director General",
    activa: true,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  };

  // ============================================
  // getAll()
  // ============================================
  describe("getAll", () => {
    it("should fetch all firmas autorizadas", async () => {
      const mockResponse = [mockFirma];
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await firmasAutorizadasService.getAll();

      expect(api.get).toHaveBeenCalledWith("/firmas-autorizadas");
      expect(result).toEqual(mockResponse);
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue([]);

      const result = await firmasAutorizadasService.getAll();

      expect(result).toEqual([]);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(firmasAutorizadasService.getAll()).rejects.toThrow(
        "Network error",
      );
    });
  });

  // ============================================
  // getAllActivas()
  // ============================================
  describe("getAllActivas", () => {
    it("should fetch only active firmas", async () => {
      const mockResponse = [{ ...mockFirma, activa: true }];
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await firmasAutorizadasService.getAllActivas();

      expect(api.get).toHaveBeenCalledWith("/firmas-autorizadas/activas");
      expect(result.every((f) => f.activa)).toBe(true);
    });

    it("should return empty array when no active firmas", async () => {
      (api.get as jest.Mock).mockResolvedValue([]);

      const result = await firmasAutorizadasService.getAllActivas();

      expect(result).toEqual([]);
    });
  });

  // ============================================
  // getForDocumento()
  // ============================================
  describe("getForDocumento", () => {
    it("should fetch two firmas for documento", async () => {
      const mockResponse = {
        firma1: mockFirma,
        firma2: { ...mockFirma, id: "2", cargo: "Subdirector" },
      };
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await firmasAutorizadasService.getForDocumento();

      expect(api.get).toHaveBeenCalledWith(
        "/firmas-autorizadas/para-documento",
      );
      expect(result.firma1).toBeDefined();
      expect(result.firma2).toBeDefined();
    });

    it("should handle error when not enough firmas", async () => {
      const error = new Error("No hay suficientes firmas autorizadas activas");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(firmasAutorizadasService.getForDocumento()).rejects.toThrow(
        "No hay suficientes firmas autorizadas activas",
      );
    });
  });

  // ============================================
  // getById()
  // ============================================
  describe("getById", () => {
    it("should fetch a single firma by id", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockFirma);

      const result = await firmasAutorizadasService.getById("1");

      expect(api.get).toHaveBeenCalledWith("/firmas-autorizadas/1");
      expect(result).toEqual(mockFirma);
    });

    it("should handle 404 error", async () => {
      const error = new Error("Firma no encontrada");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(firmasAutorizadasService.getById("999")).rejects.toThrow(
        "Firma no encontrada",
      );
    });
  });

  // ============================================
  // create()
  // ============================================
  describe("create", () => {
    const createData = {
      nombre: "María",
      apellidos: "López Sánchez",
      cargo: "Jefa de Departamento",
      activa: true,
    };

    it("should create a new firma autorizada", async () => {
      const mockCreated = { id: "2", ...createData };
      (api.post as jest.Mock).mockResolvedValue(mockCreated);

      const result = await firmasAutorizadasService.create(createData);

      expect(api.post).toHaveBeenCalledWith("/firmas-autorizadas", createData);
      expect(result).toEqual(mockCreated);
    });

    it("should handle validation errors", async () => {
      const error = new Error("El nombre es requerido");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(
        firmasAutorizadasService.create({ nombre: "", apellidos: "", cargo: "" }),
      ).rejects.toThrow("El nombre es requerido");
    });
  });

  // ============================================
  // update()
  // ============================================
  describe("update", () => {
    const updateData = {
      nombre: "Juan Carlos",
      apellidos: "Pérez García",
      cargo: "Director Ejecutivo",
      activa: true,
    };

    it("should update an existing firma", async () => {
      const mockUpdated = { id: "1", ...updateData };
      (api.put as jest.Mock).mockResolvedValue(mockUpdated);

      const result = await firmasAutorizadasService.update("1", updateData);

      expect(api.put).toHaveBeenCalledWith("/firmas-autorizadas/1", updateData);
      expect(result).toEqual(mockUpdated);
    });

    it("should handle 404 when firma not found", async () => {
      const error = new Error("Firma no encontrada");
      (api.put as jest.Mock).mockRejectedValue(error);

      await expect(
        firmasAutorizadasService.update("999", updateData),
      ).rejects.toThrow("Firma no encontrada");
    });
  });

  // ============================================
  // delete()
  // ============================================
  describe("delete", () => {
    it("should delete a firma", async () => {
      (api.delete as jest.Mock).mockResolvedValue(undefined);

      await firmasAutorizadasService.delete("1");

      expect(api.delete).toHaveBeenCalledWith("/firmas-autorizadas/1");
    });

    it("should handle 404 when firma not found", async () => {
      const error = new Error("Firma no encontrada");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(firmasAutorizadasService.delete("999")).rejects.toThrow(
        "Firma no encontrada",
      );
    });
  });
});
