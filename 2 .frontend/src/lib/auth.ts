import axios from 'axios';

// URL base de la API. Cuando tu backend en .NET esté levantado, asegúrate
// de que esta URL coincida (por ejemplo: http://localhost:5000/api)
// Puedes poner esto en un archivo .env.local eventualmente como VITE_API_URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const authService = {
  /**
   * Realiza la petición de login al backend.
   * Reemplaza "/auth/login" por el endpoint exacto que crees en .NET.
   */
  login: async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });
      
      // Se asume que el backend devuelve al menos un token.
      if (response.data && response.data.token) {
        // Guardamos el token en localStorage para mantener la sesión
        localStorage.setItem('auth_token', response.data.token);
      }
      
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        // Retornar o lanzar el error enviado por tu API de .NET (ej. "Credenciales inválidas")
        throw new Error(error.response.data?.message || 'Error al iniciar sesión');
      }
      throw new Error('No se pudo conectar con el servidor.');
    }
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    window.location.href = '/login';
  },

  getToken: () => {
    return localStorage.getItem('auth_token');
  }
};
