import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';

export interface StaffUser {
  id: string;
  nombre: string;
  apellido?: string;
  email: string;
  rolId?: string;
  rol: StaffRoleName | '';
  estado: 'activo' | 'inactivo' | 'bloqueado';
  fechaCreacion: string;
}

export type StaffRoleName = 'admin' | 'sysadmin' | 'operador' | 'cliente';

export interface StaffRole {
  id: string;
  nombre: string;
  descripcion?: string;
  fechaCreacion: string;
}

export interface CreateStaffUserPayload {
  nombre: string;
  apellido?: string;
  email: string;
  password: string;
  rolId: string;
}

export interface UpdateStaffUserPayload {
  nombre?: string;
  apellido?: string;
  rolId?: string;
  estado?: StaffUser['estado'];
}

export const staffService = {
  getUsers: async (): Promise<StaffUser[]> => {
    try {
      const response = await axios.get(`${API_URL}/staff/usuarios`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching staff users:', error);
      throw error;
    }
  },

  getRoles: async (): Promise<StaffRole[]> => {
    try {
      const response = await axios.get(`${API_URL}/staff/roles`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching staff roles:', error);
      throw error;
    }
  },

  createUser: async (user: CreateStaffUserPayload): Promise<{ id: string }> => {
    try {
      const response = await axios.post(`${API_URL}/staff/usuarios`, user, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error creating staff user:', error);
      throw error;
    }
  },

  updateUser: async (id: string, user: UpdateStaffUserPayload): Promise<{ message: string }> => {
    try {
      const response = await axios.put(`${API_URL}/staff/usuarios/${id}`, user, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error updating staff user:', error);
      throw error;
    }
  },

  deleteUser: async (id: string): Promise<void> => {
    try {
      await axios.delete(`${API_URL}/staff/usuarios/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
    } catch (error) {
      console.error('Error deleting staff user:', error);
      throw error;
    }
  },

  getFilteredUsers: async (filters: { 
    nombre?: string, 
    estado?: string, 
    rolId?: string, 
    fechaDesde?: string, 
    fechaHasta?: string 
  }): Promise<StaffUser[]> => {
    try {
      const response = await axios.get(`${API_URL}/staff/usuarios/filter`, {
        params: filters,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error filtering staff users:', error);
      throw error;
    }
  }
};
