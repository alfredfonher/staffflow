import { api } from "./api";
import {
  Provincia,
  Municipio,
  Pais,
  Cargo,
  Especialidad,
  CategoriaDocente,
  AccionColaboracion,
} from "@/types";

export const nomencladoresService = {
  async getProvincias(): Promise<Provincia[]> {
    return api.get<Provincia[]>("/nomencladores/provincias");
  },

  async getMunicipios(provinciaId?: string): Promise<Municipio[]> {
    const query = provinciaId ? `?provinciaId=${provinciaId}` : "";
    return api.get<Municipio[]>(`/nomencladores/municipios${query}`);
  },

  async getPaises(): Promise<Pais[]> {
    return api.get<Pais[]>("/nomencladores/paises");
  },

  async getCargos(): Promise<Cargo[]> {
    return api.get<Cargo[]>("/nomencladores/cargos");
  },

  async getEspecialidades(): Promise<Especialidad[]> {
    return api.get<Especialidad[]>("/nomencladores/especialidades");
  },

  async getCategoriasDocentes(): Promise<CategoriaDocente[]> {
    return api.get<CategoriaDocente[]>("/nomencladores/categorias-docentes");
  },

  async getAccionesColaboracion(): Promise<AccionColaboracion[]> {
    return api.get<AccionColaboracion[]>("/nomencladores/acciones-colaboracion");
  },

  async createCargo(data: { nombre: string }): Promise<Cargo> {
    return api.post<Cargo>("/nomencladores/cargos", data);
  },

  async createCategoriaDocente(data: { nombre: string }): Promise<CategoriaDocente> {
    return api.post<CategoriaDocente>("/nomencladores/categorias-docentes", data);
  },
};
