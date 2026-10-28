import axios from 'axios';
import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5087/api').replace(/\/+$/, '');
// El hub vive en la raíz del backend, no bajo /api.
const HUB_URL = `${API_URL.replace(/\/api$/, '')}/hubs/transitos`;

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` };
}

export type EstadoTransito = 'cobrado' | 'exento' | 'pendiente' | 'infraccion' | 'revertido';

/** Respuesta de la API (TransitoResponseDto, camelCase). */
export interface Transito {
  id: string;
  transitoId: string;
  porticoId: string;
  placa: string;
  userId?: string | null;
  categoria: string;
  monto: number;
  estado: EstadoTransito | string;
  timestamp: string;
  imagenUrl?: string | null;
  origenDeteccion: string;
  venceEn?: string | null;
  pagadoCon?: 'saldo' | 'tarjeta' | null;
  categoriaEstimada: boolean;
}

export const transitosService = {
  /** Todos los tránsitos (solo staff). */
  getAll: async (params: { estado?: string; placa?: string; page?: number; pageSize?: number } = {}): Promise<Transito[]> => {
    const res = await axios.get(`${API_URL}/transitos`, { headers: authHeaders(), params });
    return res.data;
  },

  /** Historial del cliente autenticado. */
  getMios: async (page = 1, pageSize = 50): Promise<Transito[]> => {
    const res = await axios.get(`${API_URL}/transitos/mis-transitos`, { headers: authHeaders(), params: { page, pageSize } });
    return res.data;
  },
};

/**
 * Conexión al hub de tránsitos (feed en vivo del operador). El backend exige JWT y rol de staff.
 * Quien la crea debe llamar start() y, al terminar, stop().
 */
export function crearConexionTransitos(): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(HUB_URL, { accessTokenFactory: () => localStorage.getItem('auth_token') ?? '' })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();
}

export const EVENTO_NUEVO_TRANSITO = 'NuevoTransito';
export const METODO_UNIRSE_OPERADORES = 'JoinOperadores';
