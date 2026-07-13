/** @jest-environment jsdom */
import React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Simulate } from "react-dom/test-utils";
import UsuariosPage from "./page";
import UsuarioDetailPage from "./[id]/page";
import NuevoUsuarioPage from "./nuevo/page";
import type { ManagedUser, User } from "@/types";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pushMock = jest.fn();
const replaceMock = jest.fn();
const errorMock = jest.fn();
const successMock = jest.fn();
const getAllMock = jest.fn();
const getByIdMock = jest.fn();
const createMock = jest.fn();

let mockUser: User | null = null;
let mockParams = { id: "user-123" };

const routerMock = {
  push: (...args: unknown[]) => pushMock(...args),
  replace: (...args: unknown[]) => replaceMock(...args),
};

jest.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  useParams: () => mockParams,
}));

jest.mock("@/store/auth-store", () => ({
  useAuthStore: () => ({
    hasRole: (roles: string[]) => Boolean(mockUser && roles.includes(mockUser.rol)),
  }),
}));

jest.mock("@/services/notification.service", () => ({
  NotificationService: {
    error: (...args: unknown[]) => errorMock(...args),
    success: (...args: unknown[]) => successMock(...args),
  },
}));

jest.mock("@/services/usuarios.service", () => ({
  usuariosService: {
    getAll: (...args: unknown[]) => getAllMock(...args),
    getById: (...args: unknown[]) => getByIdMock(...args),
    create: (...args: unknown[]) => createMock(...args),
  },
}));

function adminUser(): User {
  return {
    id: "admin-user",
    username: "admin-user",
    email: "admin@example.com",
    nombre: "Admin",
    apellidos: "User",
    rol: "ADMIN",
  };
}

function managedUser(overrides: Partial<ManagedUser> = {}): ManagedUser {
  return {
    id: "user-123",
    username: "mrivera",
    email: "mrivera@example.com",
    nombre: "María",
    apellidos: "Rivera",
    rol: "OPERADOR",
    mustChangePassword: true,
    activo: true,
    ultimoAcceso: null,
    createdAt: "2026-01-02T03:04:05.000Z",
    updatedAt: "2026-01-03T03:04:05.000Z",
    ...overrides,
  };
}

async function renderPage(element: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root: Root;

  await act(async () => {
    root = createRoot(container);
    root.render(element);
  });

  return {
    container,
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

async function waitFor(assertion: () => void) {
  let lastError: unknown;
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    try {
      assertion();
      return;
    } catch (error) {
      lastError = error;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    }
  }

  throw lastError;
}

function changeInput(input: HTMLInputElement, value: string) {
  act(() => {
    Simulate.change(input, { target: { value } });
  });
}

describe("user management pages", () => {
  beforeEach(() => {
    mockUser = adminUser();
    mockParams = { id: "user-123" };
    pushMock.mockClear();
    replaceMock.mockClear();
    errorMock.mockClear();
    successMock.mockClear();
    getAllMock.mockReset();
    getByIdMock.mockReset();
    createMock.mockReset();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("blocks non-admin users from the users list", async () => {
    mockUser = { ...adminUser(), rol: "OPERADOR" };

    const view = await renderPage(<UsuariosPage />);

    expect(view.container.textContent).not.toContain("Users");
    expect(errorMock).toHaveBeenCalledWith("You do not have permission to manage users.");
    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    expect(getAllMock).not.toHaveBeenCalled();

    view.cleanup();
  });

  it("shows the empty state when an admin has no users to review", async () => {
    getAllMock.mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
    });

    const view = await renderPage(<UsuariosPage />);

    await waitFor(() => {
      expect(view.container.textContent).toContain("No users found");
      expect(view.container.textContent).toContain("Create the first user or adjust your search.");
    });

    expect(getAllMock).toHaveBeenCalledWith({ page: 1, limit: 10, search: undefined });

    view.cleanup();
  });

  it("notifies admins when the users list cannot be loaded", async () => {
    getAllMock.mockRejectedValue(new Error("Network unavailable"));

    const view = await renderPage(<UsuariosPage />);

    await waitFor(() => {
      expect(errorMock).toHaveBeenCalledWith("Could not load users. Try refreshing the page.");
    });

    expect(view.container.textContent).toContain("No users found");

    view.cleanup();
  });

  it("renders loaded users for admins", async () => {
    getAllMock.mockResolvedValue({
      data: [
        managedUser(),
        managedUser({
          id: "user-456",
          username: "agarcia",
          email: "agarcia@example.com",
          nombre: "Ana",
          apellidos: "García",
          rol: "CONSULTA",
          activo: false,
        }),
      ],
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    });

    const view = await renderPage(<UsuariosPage />);

    await waitFor(() => {
      expect(view.container.textContent).toContain("María Rivera");
      expect(view.container.textContent).toContain("mrivera");
      expect(view.container.textContent).toContain("mrivera@example.com");
      expect(view.container.textContent).toContain("Ana García");
      expect(view.container.textContent).toContain("agarcia@example.com");
      expect(view.container.textContent).toContain("Inactive");
    });

    expect(getAllMock).toHaveBeenCalledWith({ page: 1, limit: 10, search: undefined });

    view.cleanup();
  });

  it("reloads the users list with the search term", async () => {
    getAllMock.mockResolvedValue({
      data: [managedUser({ nombre: "Ana", apellidos: "Search" })],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    const view = await renderPage(<UsuariosPage />);

    await waitFor(() => {
      expect(getAllMock).toHaveBeenCalledWith({ page: 1, limit: 10, search: undefined });
    });

    changeInput(view.container.querySelector('input[placeholder="Search by name, username, or email..."]') as HTMLInputElement, "ana");

    await waitFor(() => {
      expect(getAllMock).toHaveBeenCalledWith({ page: 1, limit: 10, search: "ana" });
    });

    view.cleanup();
  });

  it("blocks non-admin users from the user detail page", async () => {
    mockUser = { ...adminUser(), rol: "OPERADOR" };

    const view = await renderPage(<UsuarioDetailPage />);

    expect(view.container.textContent).not.toContain("Back to Users");
    expect(errorMock).toHaveBeenCalledWith("You do not have permission to view users.");
    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    expect(getByIdMock).not.toHaveBeenCalled();

    view.cleanup();
  });

  it("returns admins to the users list when details cannot be loaded", async () => {
    getByIdMock.mockRejectedValue(new Error("Not found"));

    const view = await renderPage(<UsuarioDetailPage />);

    await waitFor(() => {
      expect(errorMock).toHaveBeenCalledWith("Could not load user details.");
      expect(pushMock).toHaveBeenCalledWith("/dashboard/usuarios");
    });

    expect(getByIdMock).toHaveBeenCalledWith("user-123");

    view.cleanup();
  });

  it("renders fetched user details for admins", async () => {
    getByIdMock.mockResolvedValue(
      managedUser({
        username: "admin.detail",
        email: "admin.detail@example.com",
        nombre: "Admin",
        apellidos: "Detail",
        rol: "ADMIN",
        mustChangePassword: false,
        ultimoAcceso: "2026-01-04T03:04:05.000Z",
      }),
    );

    const view = await renderPage(<UsuarioDetailPage />);

    await waitFor(() => {
      expect(view.container.textContent).toContain("Admin Detail");
      expect(view.container.textContent).toContain("admin.detail");
      expect(view.container.textContent).toContain("admin.detail@example.com");
      expect(view.container.textContent).toContain("ADMIN");
      expect(view.container.textContent).toContain("Must change password");
      expect(view.container.textContent).toContain("No");
    });

    expect(getByIdMock).toHaveBeenCalledWith("user-123");

    view.cleanup();
  });

  it("blocks non-admin users from the create user page", async () => {
    mockUser = { ...adminUser(), rol: "OPERADOR" };

    const view = await renderPage(<NuevoUsuarioPage />);

    expect(view.container.textContent).not.toContain("Create User");
    expect(errorMock).toHaveBeenCalledWith("You do not have permission to create users.");
    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    expect(createMock).not.toHaveBeenCalled();

    view.cleanup();
  });

  it("creates a user for admins and navigates to the new detail page", async () => {
    createMock.mockResolvedValue(managedUser({ id: "created-user-123" }));

    const view = await renderPage(<NuevoUsuarioPage />);

    changeInput(view.container.querySelector("#nombre") as HTMLInputElement, "Created");
    changeInput(view.container.querySelector("#apellidos") as HTMLInputElement, "User");
    changeInput(view.container.querySelector("#username") as HTMLInputElement, "created.user");
    changeInput(view.container.querySelector("#email") as HTMLInputElement, "created@example.com");
    changeInput(view.container.querySelector("#password") as HTMLInputElement, "SecurePass123");

    await act(async () => {
      Simulate.submit(view.container.querySelector("form") as HTMLFormElement);
    });

    await waitFor(() => {
      expect(createMock).toHaveBeenCalledWith({
        username: "created.user",
        email: "created@example.com",
        password: "SecurePass123",
        nombre: "Created",
        apellidos: "User",
        rol: "OPERADOR",
        mustChangePassword: true,
        activo: true,
      });
      expect(successMock).toHaveBeenCalledWith("User created successfully.");
      expect(pushMock).toHaveBeenCalledWith("/dashboard/usuarios/created-user-123");
    });

    view.cleanup();
  });
});
