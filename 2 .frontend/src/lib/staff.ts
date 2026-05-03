import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';

export interface StaffUser {
  id: string;
  nombre: string;
  email: string;
  rol: 'admin' | 'operador' | 'tecnico';
  estado: 'activo' | 'inactivo';
  fechaCreacion: string;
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

  createUser: async (user: Omit<StaffUser, 'id' | 'fechaCreacion'>): Promise<StaffUser> => {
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

  updateUser: async (id: string, user: Partial<StaffUser>): Promise<StaffUser> => {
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
  }
};
