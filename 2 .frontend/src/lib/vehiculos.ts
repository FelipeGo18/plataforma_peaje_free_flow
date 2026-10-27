import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` };
}

export interface Vehiculo {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  anio: number;
  categoria: string;
  /** False mientras el staff no confirme una categoría exenta (MOTO, oficial, diplomático). */
  categoriaVerificada: boolean;
  rfidTag?: string | null;
  activo: boolean;
  creadoEn: string;
}

export interface CreateVehiculoPayload {
  placa: string;
  marca: string;
  modelo: string;
  anio: number;
  categoria: string;
  rfidTag?: string | null;
}

/** Catálogo único de categorías (GET /api/categorias). No mantener listas locales. */
export interface CategoriaCatalogo {
  codigo: string;
  nombre: string;
  exenta: boolean;
  requiereVerificacion: boolean;
}

export const categoriasService = {
  getCatalogo: async (): Promise<CategoriaCatalogo[]> => {
    const res = await axios.get(`${API_URL}/categorias`);
    return res.data;
  },
};

export const vehiculosService = {
  getAll: async (): Promise<Vehiculo[]> => {
    const res = await axios.get(`${API_URL}/vehiculos`, { headers: authHeaders() });
    return res.data;
  },

  create: async (payload: CreateVehiculoPayload): Promise<Vehiculo> => {
    const res = await axios.post(`${API_URL}/vehiculos`, payload, { headers: authHeaders() });
    return res.data;
  },

  update: async (id: string, payload: CreateVehiculoPayload): Promise<Vehiculo> => {
    const res = await axios.put(`${API_URL}/vehiculos/${id}`, payload, { headers: authHeaders() });
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/vehiculos/${id}`, { headers: authHeaders() });
  },

  /** Staff: vehículos con categoría exenta pendiente de verificar (RN-10). */
  getPorVerificar: async (): Promise<Vehiculo[]> => {
    const res = await axios.get(`${API_URL}/vehiculos/por-verificar`, { headers: authHeaders() });
    return res.data;
  },

  /** Staff: confirma o corrige la categoría de un vehículo. */
  verificarCategoria: async (id: string, categoria: string): Promise<Vehiculo> => {
    const res = await axios.patch(`${API_URL}/vehiculos/${id}/verificar-categoria`, { categoria }, { headers: authHeaders() });
    return res.data;
  },
};
