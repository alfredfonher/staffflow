import { api } from "./api";
import { ApiResponse, ManagedUser, UserRole, UsuarioFilters } from "@/types";

export interface CreateUsuarioData {
  username: string;
  email: string;
  password: string;
  nombre: string;
  apellidos: string;
  rol?: UserRole;
  mustChangePassword?: boolean;
  activo?: boolean;
}

export const usuariosService = {
  async getAll(filters: UsuarioFilters = {}): Promise<ApiResponse<ManagedUser[]>> {
    const params = new URLSearchParams();

    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());
    if (filters.search) params.append("search", filters.search);

    const query = params.toString();
    return api.get<ApiResponse<ManagedUser[]>>(
      `/usuarios${query ? `?${query}` : ""}`,
    );
  },

  async getById(id: string): Promise<ManagedUser> {
    return api.get<ManagedUser>(`/usuarios/${id}`);
  },

  async create(data: CreateUsuarioData): Promise<ManagedUser> {
    return api.post<ManagedUser>("/usuarios", {
      ...data,
      email: data.email.trim().toLowerCase(),
      username: data.username.trim(),
      nombre: data.nombre.trim(),
      apellidos: data.apellidos.trim(),
    });
  },
};
