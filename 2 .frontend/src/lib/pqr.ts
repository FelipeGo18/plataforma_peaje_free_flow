import { supabase } from './supabase';

export interface PqrCategoria {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface Peaje {
  id: string;
  nombre: string;
  ubicacion: string;
}

export interface Pqr {
  id: string;
  usuario_id: string;
  categoria_id: string;
  peaje_id: string | null;
  radicado: string;
  asunto: string;
  estado: 'abierto' | 'en_proceso' | 'resuelto' | 'cerrado';
  prioridad: 'baja' | 'media' | 'alta' | 'urgente';
  creado_en: string;
  actualizado_en: string;
  pqr_categorias?: PqrCategoria;
  peajes?: Peaje;
}

export interface PqrMensaje {
  id: string;
  pqr_id: string;
  remitente_id: string;
  contenido: string;
  es_interno: boolean;
  adjuntos: string[] | null;
  creado_en: string;
  usuarios?: {
    nombre: string;
    apellido: string;
  };
}

export const pqrService = {
  async getCategorias() {
    const { data, error } = await supabase
      .from('pqr_categorias')
      .select('*')
      .order('nombre');
    if (error) throw error;
    return data as PqrCategoria[];
  },

  async getPeajes() {
    const { data, error } = await supabase
      .from('peajes')
      .select('*')
      .eq('activo', true)
      .order('nombre');
    if (error) throw error;
    return data as Peaje[];
  },

  async getMyPqrs() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('No user found');

    const { data, error } = await supabase
      .from('pqrs')
      .select(`
        *,
        pqr_categorias (*),
        peajes (*)
      `)
      .eq('usuario_id', user.id)
      .order('creado_en', { ascending: false });
    
    if (error) throw error;
    return data as Pqr[];
  },

  async getPqrDetails(id: string) {
    const { data, error } = await supabase
      .from('pqrs')
      .select(`
        *,
        pqr_categorias (*),
        peajes (*)
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as Pqr;
  },

  async getMessages(pqrId: string) {
    const { data, error } = await supabase
      .from('pqr_mensajes')
      .select(`
        *,
        usuarios (nombre, apellido)
      `)
      .eq('pqr_id', pqrId)
      .order('creado_en', { ascending: true });
    
    if (error) throw error;
    return data as PqrMensaje[];
  },

  async createPqr(pqr: Omit<Pqr, 'id' | 'usuario_id' | 'radicado' | 'estado' | 'creado_en' | 'actualizado_en'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('No user found');

    // Generate a simple radicado
    const radicado = `PQR-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

    const { data, error } = await supabase
      .from('pqrs')
      .insert([{
        ...pqr,
        usuario_id: user.id,
        radicado,
        estado: 'abierto',
        prioridad: pqr.prioridad || 'media'
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data as Pqr;
  },

  async addMessage(pqrId: string, contenido: string, adjuntos: string[] = []) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('No user found');

    const { data, error } = await supabase
      .from('pqr_mensajes')
      .insert([{
        pqr_id: pqrId,
        remitente_id: user.id,
        contenido,
        adjuntos
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data as PqrMensaje;
  }
};
