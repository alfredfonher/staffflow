import { authService } from "./auth.service";
import { api } from "./api";
import { User } from "@/types";

// Mock the api module
jest.mock("./api", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe("authService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // login()
  // ============================================
  describe("login", () => {
    const mockUser: User = {
      id: "1",
      username: "admin",
      email: "admin@example.com",
      nombre: "Administrador",
      apellidos: "Sistema",
      rol: "ADMIN",
    };

    const credentials = {
      username: "admin",
      password: "Admin123!",
    };

    it("should login successfully", async () => {
      const mockResponse = {
        accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        user: mockUser,
      };
      (api.post as jest.Mock).mockResolvedValue(mockResponse);

      const result = await authService.login(credentials);

      expect(api.post).toHaveBeenCalledWith(
        "/auth/login",
        credentials,
        { requireAuth: false },
      );
      expect(result.accessToken).toBeDefined();
      expect(result.user).toEqual(mockUser);
    });

    it("should handle invalid credentials", async () => {
      const error = new Error("Credenciales inválidas");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(
        authService.login({ username: "wrong", password: "wrong" }),
      ).rejects.toThrow("Credenciales inválidas");
    });

    it("should handle inactive user", async () => {
      const error = new Error("Usuario inactivo");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(authService.login(credentials)).rejects.toThrow(
        "Usuario inactivo",
      );
    });

    it("should call with requireAuth: false", async () => {
      const mockResponse = {
        accessToken: "token",
        user: mockUser,
      };
      (api.post as jest.Mock).mockResolvedValue(mockResponse);

      await authService.login(credentials);

      const call = (api.post as jest.Mock).mock.calls[0];
      expect(call[2]).toEqual({ requireAuth: false });
    });
  });

  // ============================================
  // refreshToken()
  // ============================================
  describe("refreshToken", () => {
    const mockUser: User = {
      id: "1",
      username: "admin",
      email: "admin@example.com",
      nombre: "Administrador",
      apellidos: "Sistema",
      rol: "ADMIN",
    };

    it("should refresh token successfully", async () => {
      const mockResponse = {
        accessToken: "newAccessToken",
        user: mockUser,
      };
      (api.post as jest.Mock).mockResolvedValue(mockResponse);

      const result = await authService.refreshToken("oldRefreshToken");

      expect(api.post).toHaveBeenCalledWith(
        "/auth/refresh",
        { refreshToken: "oldRefreshToken" },
        { requireAuth: false },
      );
      expect(result.accessToken).toBe("newAccessToken");
    });

    it("should handle expired refresh token", async () => {
      const error = new Error("Refresh token expirado");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(
        authService.refreshToken("expiredToken"),
      ).rejects.toThrow("Refresh token expirado");
    });

    it("should handle invalid refresh token", async () => {
      const error = new Error("Refresh token inválido");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(
        authService.refreshToken("invalidToken"),
      ).rejects.toThrow("Refresh token inválido");
    });
  });

  // ============================================
  // logout()
  // ============================================
  describe("logout", () => {
    it("should logout successfully", async () => {
      (api.post as jest.Mock).mockResolvedValue(undefined);

      await authService.logout("refreshToken123");

      expect(api.post).toHaveBeenCalledWith("/auth/logout", {
        refreshToken: "refreshToken123",
      });
    });

    it("should handle logout error gracefully", async () => {
      const error = new Error("Error al cerrar sesión");
      (api.post as jest.Mock).mockRejectedValue(error);

      await expect(authService.logout("token")).rejects.toThrow(
        "Error al cerrar sesión",
      );
    });
  });

  // ============================================
  // getProfile()
  // ============================================
  describe("getProfile", () => {
    const mockUser: User = {
      id: "1",
      username: "admin",
      email: "admin@example.com",
      nombre: "Administrador",
      apellidos: "Sistema",
      rol: "ADMIN",
      ultimoAcceso: "2024-01-15T10:30:00Z",
    };

    it("should get user profile", async () => {
      (api.get as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.getProfile();

      expect(api.get).toHaveBeenCalledWith("/auth/me");
      expect(result).toEqual(mockUser);
    });

    it("should handle unauthorized error", async () => {
      const error = new Error("No autorizado");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(authService.getProfile()).rejects.toThrow("No autorizado");
    });

    it("should handle token expired", async () => {
      const error = new Error("Token expirado");
      (api.get as jest.Mock).mockRejectedValue(error);

      await expect(authService.getProfile()).rejects.toThrow("Token expirado");
    });
  });
});
