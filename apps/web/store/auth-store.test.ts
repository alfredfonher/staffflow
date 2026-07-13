import { useAuthStore } from "./auth-store";
import { User } from "@/types";

// Helper to act on state changes
const act = (callback: () => void) => {
  callback();
};

// Mock zustand persist
jest.mock("zustand/middleware", () => ({
  persist: jest.fn((fn) => fn),
}));

describe("useAuthStore", () => {
  // Reset store before each test
  beforeEach(() => {
    // Reset to initial state
    act(() => {
      useAuthStore.setState({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isLoading: true,
      });
    });
  });

  // ============================================
  // Initial State
  // ============================================
  describe("initial state", () => {
    it("should have correct initial values", () => {
      const state = useAuthStore.getState();

      expect(state.user).toBeNull();
      expect(state.accessToken).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(true);
    });
  });

  // ============================================
  // setUser()
  // ============================================
  describe("setUser", () => {
    it("should set user", () => {
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      expect(useAuthStore.getState().user).toEqual(user);
    });

    it("should set user to null", () => {
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      act(() => {
        useAuthStore.getState().setUser(null);
      });

      expect(useAuthStore.getState().user).toBeNull();
    });
  });

  // ============================================
  // setAccessToken()
  // ============================================
  describe("setAccessToken", () => {
    it("should set access token", () => {
      act(() => {
        useAuthStore.getState().setAccessToken("new-token-123");
      });

      expect(useAuthStore.getState().accessToken).toBe("new-token-123");
    });

    it("should set access token to null", () => {
      act(() => {
        useAuthStore.getState().setAccessToken("token");
      });

      act(() => {
        useAuthStore.getState().setAccessToken(null);
      });

      expect(useAuthStore.getState().accessToken).toBeNull();
    });
  });

  // ============================================
  // setIsLoading()
  // ============================================
  describe("setIsLoading", () => {
    it("should set loading state", () => {
      act(() => {
        useAuthStore.getState().setIsLoading(false);
      });

      expect(useAuthStore.getState().isLoading).toBe(false);
    });

    it("should set loading to true", () => {
      act(() => {
        useAuthStore.getState().setIsLoading(false);
      });

      act(() => {
        useAuthStore.getState().setIsLoading(true);
      });

      expect(useAuthStore.getState().isLoading).toBe(true);
    });
  });

  // ============================================
  // login()
  // ============================================
  describe("login", () => {
    it("should set all auth properties on login", () => {
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().login(user, "access-token-xyz");
      });

      const state = useAuthStore.getState();
      expect(state.user).toEqual(user);
      expect(state.accessToken).toBe("access-token-xyz");
      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it("should override previous auth state", () => {
      const user1: User = {
        id: "1",
        username: "user1",
        email: "user1@example.com",
        nombre: "User",
        apellidos: "One",
        rol: "OPERADOR",
      };

      const user2: User = {
        id: "2",
        username: "user2",
        email: "user2@example.com",
        nombre: "User",
        apellidos: "Two",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().login(user1, "token1");
      });

      act(() => {
        useAuthStore.getState().login(user2, "token2");
      });

      const state = useAuthStore.getState();
      expect(state.user).toEqual(user2);
      expect(state.accessToken).toBe("token2");
    });
  });

  // ============================================
  // logout()
  // ============================================
  describe("logout", () => {
    it("should clear all auth properties on logout", () => {
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().login(user, "token");
      });

      act(() => {
        useAuthStore.getState().logout();
      });

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.accessToken).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
    });
  });

  // ============================================
  // hasRole()
  // ============================================
  describe("hasRole", () => {
    it("should return true when user has the role", () => {
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(true);
      expect(useAuthStore.getState().hasRole(["ADMIN", "OPERADOR"])).toBe(true);
    });

    it("should return false when user does not have the role", () => {
      const user: User = {
        id: "1",
        username: "consulta",
        email: "consulta@example.com",
        nombre: "Consulta",
        apellidos: "User",
        rol: "CONSULTA",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(false);
      expect(useAuthStore.getState().hasRole(["ADMIN", "OPERADOR"])).toBe(false);
    });

    it("should return false when user is null", () => {
      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(false);
    });

    it("should handle OPERADOR role", () => {
      const user: User = {
        id: "1",
        username: "operador",
        email: "operador@example.com",
        nombre: "Operador",
        apellidos: "User",
        rol: "OPERADOR",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      expect(useAuthStore.getState().hasRole(["OPERADOR"])).toBe(true);
      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(false);
    });

    it("should handle CONSULTA role", () => {
      const user: User = {
        id: "1",
        username: "consulta",
        email: "consulta@example.com",
        nombre: "Consulta",
        apellidos: "User",
        rol: "CONSULTA",
      };

      act(() => {
        useAuthStore.getState().setUser(user);
      });

      expect(useAuthStore.getState().hasRole(["CONSULTA"])).toBe(true);
    });
  });

  // ============================================
  // Integration tests
  // ============================================
  describe("integration", () => {
    it("should handle complete login/logout flow", () => {
      // Initial state
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useAuthStore.getState().isLoading).toBe(true);

      // Login
      const user: User = {
        id: "1",
        username: "admin",
        email: "admin@example.com",
        nombre: "Admin",
        apellidos: "User",
        rol: "ADMIN",
      };

      act(() => {
        useAuthStore.getState().login(user, "token");
      });

      expect(useAuthStore.getState().isAuthenticated).toBe(true);
      expect(useAuthStore.getState().isLoading).toBe(false);
      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(true);

      // Logout
      act(() => {
        useAuthStore.getState().logout();
      });

      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().hasRole(["ADMIN"])).toBe(false);
    });
  });
});
