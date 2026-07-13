import { papeleraService, tipoPapeleraLabels, tipoPapeleraColors } from "./papelera.service";
import { api } from "./api";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}));

describe("papeleraService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockPapeleraItem = {
    id: "1",
    tipo: "PROFESOR" as const,
    registroId: "prof-1",
    datos: { nombre: "Juan", apellidos: "Pérez" },
    eliminadoPor: "admin-1",
    nombreUsuario: "Administrador",
    motivo: "Error de registro",
    createdAt: "2024-01-15T10:30:00Z",
  };

  // ============================================
  // getAll()
  // ============================================
  describe("getAll", () => {
    const mockResponse = {
      data: [mockPapeleraItem],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    };

    it("should fetch all papelera items without filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await papeleraService.getAll();

      expect(api.get).toHaveBeenCalledWith("/papelera");
      expect(result).toEqual(mockResponse);
    });

    it("should construct query params with filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = { tipo: "PROFESOR", page: 2, limit: 20 };

      await papeleraService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith(
        "/papelera?tipo=PROFESOR&page=2&limit=20",
      );
    });

    it("should ignore undefined filters", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockResponse);
      const filters = { page: 1, tipo: undefined };

      await papeleraService.getAll(filters);

      expect(api.get).toHaveBeenCalledWith("/papelera?page=1");
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      const result = await papeleraService.getAll();

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.getAll()).rejects.toThrow("Network error");
    });
  });

  // ============================================
  // getById()
  // ============================================
  describe("getById", () => {
    it("should fetch a single papelera item by id", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockPapeleraItem);

      const result = await papeleraService.getById("1");

      expect(api.get).toHaveBeenCalledWith("/papelera/1");
      expect(result).toEqual(mockPapeleraItem);
    });

    it("should handle 404 error", async () => {
      const error = new Error("Elemento no encontrado en papelera");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.getById("999")).rejects.toThrow(
        "Elemento no encontrado en papelera",
      );
    });
  });

  // ============================================
  // restaurar()
  // ============================================
  describe("restaurar", () => {
    it("should restore a deleted item", async () => {
      const mockResponse = { id: "1", restoredAt: "2024-01-20T14:00:00Z" };
      (api.post as jest.Mock).mockResolvedValue(mockResponse);

      const result = await papeleraService.restaurar("1");

      expect(api.post).toHaveBeenCalledWith("/papelera/1/restaurar");
      expect(result.restoredAt).toBeDefined();
    });

    it("should handle restore error", async () => {
      const error = new Error("No se puede restaurar: registro duplicado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.restaurar("1")).rejects.toThrow(
        "No se puede restaurar: registro duplicado",
      );
    });

    it("should handle item not found", async () => {
      const error = new Error("Elemento no encontrado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.restaurar("999")).rejects.toThrow(
        "Elemento no encontrado",
      );
    });
  });

  // ============================================
  // eliminarPermanente()
  // ============================================
  describe("eliminarPermanente", () => {
    it("should permanently delete an item", async () => {
      (api.delete as jest.Mock).mockResolvedValue(undefined);

      await papeleraService.eliminarPermanente("1");

      expect(api.delete).toHaveBeenCalledWith("/papelera/1");
    });

    it("should handle permanent delete error", async () => {
      const error = new Error("No se puede eliminar permanentemente");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.eliminarPermanente("1")).rejects.toThrow(
        "No se puede eliminar permanentemente",
      );
    });

    it("should handle item not found", async () => {
      const error = new Error("Elemento no encontrado");
      (api.delete as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.eliminarPermanente("999")).rejects.toThrow(
        "Elemento no encontrado",
      );
    });
  });

  // ============================================
  // vaciarPapelera()
  // ============================================
  describe("vaciarPapelera", () => {
    it("should empty the trash", async () => {
      (api.post as jest.Mock).mockResolvedValue({ deleted: 5 });

      await papeleraService.vaciarPapelera();

      expect(api.post).toHaveBeenCalledWith("/papelera/vaciar");
    });

    it("should handle empty trash error", async () => {
      const error = new Error("Error al vaciar papelera");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(papeleraService.vaciarPapelera()).rejects.toThrow(
        "Error al vaciar papelera",
      );
    });
  });

  // ============================================
  // Constants
  // ============================================
  describe("constants", () => {
    it("should have correct labels for all types", () => {
      expect(tipoPapeleraLabels.PROFESOR).toBe("Profesor");
      expect(tipoPapeleraLabels.CONTRATO).toBe("Contrato");
      expect(tipoPapeleraLabels.PASAPORTE).toBe("Pasaporte");
      expect(tipoPapeleraLabels.VISA).toBe("Visa");
      expect(tipoPapeleraLabels.PRORROGA).toBe("Prórroga");
      expect(tipoPapeleraLabels.USUARIO).toBe("Usuario");
    });

    it("should have correct colors for all types", () => {
      expect(tipoPapeleraColors.PROFESOR).toContain("blue");
      expect(tipoPapeleraColors.CONTRATO).toContain("green");
      expect(tipoPapeleraColors.PASAPORTE).toContain("purple");
      expect(tipoPapeleraColors.VISA).toContain("yellow");
      expect(tipoPapeleraColors.PRORROGA).toContain("orange");
      expect(tipoPapeleraColors.USUARIO).toContain("red");
    });
  });
});
