import axios from "axios";
import {
  clearSessionStorage,
  expireSession,
  installAxiosSessionInterceptors,
  isTokenExpired,
} from "@/lib/session";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5087/api";

installAxiosSessionInterceptors(axios, API_URL);

export interface ProfileResponseDto {
  userId: string;
  email: string;
  nombre: string;
  apellido: string;
  rol?: string;
}

/** Convierte códigos de error del backend/Supabase a mensajes amigables en español */
function mensajeAmigable(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    return "No se pudo conectar con el servidor. Verifica tu conexión.";
  }

  const data = error.response.data;
  const status = error.response.status;

  // Mapa de error_code de Supabase → mensaje legible
  const ERRORES: Record<string, string> = {
    invalid_credentials:   "Correo o contraseña incorrectos.",
    email_not_confirmed:   "Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada.",
    user_already_exists:   "Ya existe una cuenta con este correo electrónico.",
    email_taken:           "Ya existe una cuenta con este correo electrónico.",
    weak_password:         "La contraseña es muy débil. Usa al menos 6 caracteres.",
    over_request_rate_limit: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
    user_not_found:        "No encontramos una cuenta con ese correo.",
    session_not_found:     "La sesión expiró. Vuelve a iniciar sesión.",
    user_blocked:          "Tu cuenta ha sido bloqueada. Contacta al administrador.",
  };

  // Intentar leer el error_code de Supabase
  const errorCode: string = data?.error_code ?? data?.code ?? "";
  if (errorCode && ERRORES[errorCode]) {
    return ERRORES[errorCode];
  }

  // Si el mensaje del backend es una clave conocida (ej: "user_blocked"), traducirlo
  if (data?.message && ERRORES[data.message]) {
    return ERRORES[data.message];
  }

  // Si el backend envió un mensaje explícito, usarlo directamente
  if (data?.message) return data.message;

  // Fallback por código HTTP
  if (status === 400) return "Los datos ingresados no son válidos. Revísalos e intenta de nuevo.";
  if (status === 401) return "No tienes autorización. Verifica tus credenciales.";
  if (status === 403) return "No tienes permiso para realizar esta acción.";
  if (status === 404) return "Servicio no encontrado. Contacta al administrador.";
  if (status >= 500) return "Error en el servidor. Intenta más tarde.";

  return "Ocurrió un error inesperado.";
}

export const authService = {
  login: async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, { email, password });
      const data = response.data;
      clearSessionStorage();
      if (data?.token)   localStorage.setItem("auth_token", data.token);
      if (data?.refreshToken) localStorage.setItem("refresh_token", data.refreshToken);
      if (data?.userId)  localStorage.setItem("user_id", data.userId);
      if (data?.email)   localStorage.setItem("user_email", data.email);
      if (data?.rol)     localStorage.setItem("user_rol", String(data.rol).toLowerCase());
      return data;
    } catch (error) {
      throw new Error(mensajeAmigable(error));
    }
  },

  register: async (email: string, password: string) => {
    try {
      console.log('Enviando registro:', { email, password });
      const response = await axios.post(`${API_URL}/auth/register`, { email, password });
      console.log('Respuesta del backend:', response.data);
      // No guardamos token aquí porque el usuario debe confirmar su correo primero
      return response.data;
    } catch (error) {
      console.error('Error en registro:', error);
      throw new Error(mensajeAmigable(error));
    }
  },

  oauthLogin: async (provider: string) => {
    try {
      const response = await axios.post(`${API_URL}/auth/oauth/login`, {
        provider,
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      const url = response.data?.message;
      if (!url) throw new Error("No se pudo iniciar sesión con Google.");
      window.location.href = url;
    } catch (error) {
      throw new Error(mensajeAmigable(error));
    }
  },

  oauthCallback: async (accessToken: string, refreshToken?: string | null) => {
    try {
      const response = await axios.post(`${API_URL}/auth/oauth/callback`, {
        accessToken,
        refreshToken,
      });
      const data = response.data;
      clearSessionStorage();
      if (data?.token) localStorage.setItem("auth_token", data.token);
      if (data?.refreshToken) localStorage.setItem("refresh_token", data.refreshToken);
      if (data?.userId) localStorage.setItem("user_id", data.userId);
      if (data?.email) localStorage.setItem("user_email", data.email);
      if (data?.rol) localStorage.setItem("user_rol", String(data.rol).toLowerCase());
      return data;
    } catch (error) {
      throw new Error(mensajeAmigable(error));
    }
  },

  logout: () => {
    clearSessionStorage();
    window.location.href = "/login";
  },

  getToken: () => localStorage.getItem("auth_token"),

  getRol: () => localStorage.getItem("user_rol"),

  isAuthenticated: () => {
    const token = localStorage.getItem("auth_token");
    if (!token) return false;
    if (isTokenExpired(token)) {
      expireSession();
      return false;
    }
    return true;
  },

  getProfile: async (): Promise<ProfileResponseDto> => {
    const token = localStorage.getItem("auth_token");
    if (!token) throw new Error("No hay sesión activa. Por favor inicia sesión.");

    try {
      const response = await axios.get(`${API_URL}/auth/perfil`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error: any) {
      // Si es error de conexión, dar mensaje más específico
      if (!error.response && error.request) {
        throw new Error("No se pudo conectar con el servidor. Verifica que el backend esté corriendo en http://localhost:5087");
      }
      throw new Error(mensajeAmigable(error));
    }
  },

  updateProfile: async (nombre: string, apellido: string) => {
    const token = localStorage.getItem("auth_token");
    if (!token) throw new Error("No hay sesión activa. Por favor inicia sesión.");

    try {
      const response = await axios.put(`${API_URL}/auth/perfil`,
        { nombre, apellido },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error: any) {
      if (!error.response && error.request) {
        throw new Error("No se pudo conectar con el servidor. Verifica que el backend esté corriendo.");
      }
      throw new Error(mensajeAmigable(error));
    }
  },

  /** Devuelve la ruta home según el rol del usuario */
  getRedirectByRol: (rol: string | null): string => {
    switch (rol?.toLowerCase()) {
      case "sysadmin":  return "/sysadmin";
      case "operador":  return "/operador";
      case "cliente":   return "/cliente";
      default:          return "/";
    }
  },
};
