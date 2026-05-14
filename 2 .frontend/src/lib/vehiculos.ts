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

export const CATEGORIAS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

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
};
