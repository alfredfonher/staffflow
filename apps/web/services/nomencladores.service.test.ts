import { nomencladoresService } from "./nomencladores.service";
import { api } from "./api";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
  },
}));

describe("nomencladoresService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // getProvincias()
  // ============================================
  describe("getProvincias", () => {
    const mockProvincias = [
      { id: "1", codigo: "PRI", nombre: "Pinar del Río" },
      { id: "2", codigo: "ART", nombre: "Artemisa" },
      { id: "15", codigo: "HAB", nombre: "La Habana" },
    ];

    it("should fetch all provincias", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockProvincias);

      const result = await nomencladoresService.getProvincias();

      expect(api.get).toHaveBeenCalledWith("/nomencladores/provincias");
      expect(result).toEqual(mockProvincias);
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue([]);

      const result = await nomencladoresService.getProvincias();

      expect(result).toEqual([]);
    });

    it("should propagate API errors", async () => {
      const error = new Error("Network error");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(nomencladoresService.getProvincias()).rejects.toThrow(
        "Network error",
      );
    });
  });

  // ============================================
  // getMunicipios()
  // ============================================
  describe("getMunicipios", () => {
    const mockMunicipios = [
      { id: "1", codigo: "101", nombre: "Playa", provinciaId: "15" },
      { id: "2", codigo: "102", nombre: "Plaza", provinciaId: "15" },
    ];

    it("should fetch all municipios without filter", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockMunicipios);

      const result = await nomencladoresService.getMunicipios();

      expect(api.get).toHaveBeenCalledWith("/nomencladores/municipios");
      expect(result).toEqual(mockMunicipios);
    });

    it("should fetch municipios filtered by provinciaId", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockMunicipios);

      await nomencladoresService.getMunicipios("15");

      expect(api.get).toHaveBeenCalledWith(
        "/nomencladores/municipios?provinciaId=15",
      );
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue([]);

      const result = await nomencladoresService.getMunicipios("99");

      expect(result).toEqual([]);
    });
  });

  // ============================================
  // getPaises()
  // ============================================
  describe("getPaises", () => {
    const mockPaises = [
      { id: "1", codigo: "CU", nombre: "Cuba", nombreEs: "Cuba" },
      { id: "2", codigo: "MX", nombre: "Mexico", nombreEs: "México" },
      { id: "3", codigo: "ES", nombre: "Spain", nombreEs: "España" },
    ];

    it("should fetch all paises", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockPaises);

      const result = await nomencladoresService.getPaises();

      expect(api.get).toHaveBeenCalledWith("/nomencladores/paises");
      expect(result).toEqual(mockPaises);
    });

    it("should handle empty response", async () => {
      (api.get as jest.Mock).mockResolvedValue([]);

      const result = await nomencladoresService.getPaises();

      expect(result).toEqual([]);
    });
  });

  // ============================================
  // getCargos()
  // ============================================
  describe("getCargos", () => {
    const mockCargos = [
      { id: "1", codigo: "PROF", nombre: "Profesor", descripcion: "Profesor titular" },
      { id: "2", codigo: "JDEP", nombre: "Jefe de Departamento" },
    ];

    it("should fetch all cargos", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockCargos);

      const result = await nomencladoresService.getCargos();

      expect(api.get).toHaveBeenCalledWith("/nomencladores/cargos");
      expect(result).toEqual(mockCargos);
    });
  });

  // ============================================
  // getEspecialidades()
  // ============================================
  describe("getEspecialidades", () => {
    const mockEspecialidades = [
      { id: "1", codigo: "MAT", nombre: "Matemática" },
      { id: "2", codigo: "FIS", nombre: "Física" },
      { id: "3", codigo: "LEN", nombre: "Lengua Española" },
    ];

    it("should fetch all especialidades", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockEspecialidades);

      const result = await nomencladoresService.getEspecialidades();

      expect(api.get).toHaveBeenCalledWith("/nomencladores/especialidades");
      expect(result).toEqual(mockEspecialidades);
    });
  });

  // ============================================
  // getCategoriasDocentes()
  // ============================================
  describe("getCategoriasDocentes", () => {
    const mockCategorias = [
      { id: "1", codigo: "ASIS", nombre: "Asistente" },
      { id: "2", codigo: "AUX", nombre: "Auxiliar" },
      { id: "3", codigo: "TIT", nombre: "Titular" },
    ];

    it("should fetch all categorias docentes", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockCategorias);

      const result = await nomencladoresService.getCategoriasDocentes();

      expect(api.get).toHaveBeenCalledWith(
        "/nomencladores/categorias-docentes",
      );
      expect(result).toEqual(mockCategorias);
    });
  });

  // ============================================
  // Error handling for all methods
  // ============================================
  describe("error handling", () => {
    it("should propagate errors from getPaises", async () => {
      const error = new Error("Service unavailable");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(nomencladoresService.getPaises()).rejects.toThrow(
        "Service unavailable",
      );
    });

    it("should propagate errors from getCargos", async () => {
      const error = new Error("Service unavailable");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(nomencladoresService.getCargos()).rejects.toThrow(
        "Service unavailable",
      );
    });
  });
});
