import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5087/api";

export const authService = {
  login: async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password,
      });

      if (response.data && response.data.token) {
        // Guardamos el token en localStorage para mantener la sesión
        localStorage.setItem("auth_token", response.data.token);
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          error.response.data?.message || "Error al iniciar sesión",
        );
      }
      throw new Error("No se pudo conectar con el servidor.");
    }
  },

  register: async (email: string, password: string) => {
    try {
      
      const response = await axios.post(`${API_URL}/auth/register`, {
        email,
        password,
      });

      if (response.data && response.data.token) {
        localStorage.setItem("auth_token", response.data.token);
      }

      return response.data;

    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          error.response.data?.message || "Error al registrar el usuario",
        );
      }
      throw new Error("No se pudo conectar con el servidor");
    }
  },

  logout: () => {
    localStorage.removeItem("auth_token");
    window.location.href = "/login";
  },

  getToken: () => {
    return localStorage.getItem("auth_token");
  },
};
