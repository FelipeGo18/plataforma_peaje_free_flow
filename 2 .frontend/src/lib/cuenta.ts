import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` };
}

export interface Cuenta {
  userId: string;
  saldo: number;
  actualizadoEn: string;
}

export interface Movimiento {
  id: string;
  tipo: 'recarga' | 'debito';
  monto: number;
  concepto: string;
  fecha: string;
}

export const cuentaService = {
  getSaldo: async (): Promise<Cuenta> => {
    const res = await axios.get(`${API_URL}/cuenta/saldo`, { headers: authHeaders() });
    return res.data;
  },

  recargar: async (monto: number): Promise<Cuenta> => {
    const res = await axios.post(`${API_URL}/cuenta/recargar`, { monto }, { headers: authHeaders() });
    return res.data;
  },

  getMovimientos: async (): Promise<Movimiento[]> => {
    const res = await axios.get(`${API_URL}/cuenta/movimientos`, { headers: authHeaders() });
    return res.data;
  },
};
