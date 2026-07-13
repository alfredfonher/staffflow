import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { User } from "@/types";
import { Sidebar } from "./sidebar";

let mockUser: User | null = null;

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    React.createElement("a", { href: href?.toString(), ...props }, children),
}));

jest.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

jest.mock("@/store/auth-store", () => ({
  useAuthStore: () => ({
    user: mockUser,
    logout: jest.fn(),
  }),
}));

function userWithRole(rol: User["rol"]): User {
  return {
    id: `${rol.toLowerCase()}-user`,
    username: `${rol.toLowerCase()}-user`,
    email: `${rol.toLowerCase()}-user@example.com`,
    nombre: "Test",
    apellidos: "User",
    rol,
  };
}

describe("Sidebar", () => {
  afterEach(() => {
    mockUser = null;
  });

  it("renders the Users link only for ADMIN users", () => {
    mockUser = userWithRole("ADMIN");
    const adminMarkup = renderToStaticMarkup(React.createElement(Sidebar));

    mockUser = userWithRole("OPERADOR");
    const operatorMarkup = renderToStaticMarkup(React.createElement(Sidebar));

    expect(adminMarkup).toContain('href="/dashboard/usuarios"');
    expect(adminMarkup).toContain("Users");
    expect(operatorMarkup).not.toContain('href="/dashboard/usuarios"');
    expect(operatorMarkup).not.toContain("Users");
  });
});
