import { useState, useEffect, useCallback } from 'react';
import { pqrService } from '@/lib/pqr';
import type { Pqr, PqrCategoria, PqrMensaje, Peaje } from '@/lib/pqr';
import { toast } from 'sonner';

export function usePqrs() {
  const [pqrs, setPqrs] = useState<Pqr[]>([]);
  const [categorias, setCategorias] = useState<PqrCategoria[]>([]);
  const [peajes, setPeajes] = useState<Peaje[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [pqrData, catData, peajeData] = await Promise.all([
        pqrService.getMyPqrs(),
        pqrService.getCategorias(),
        pqrService.getPeajes()
      ]);
      setPqrs(pqrData);
      setCategorias(catData);
      setPeajes(peajeData);
    } catch (error) {
      console.error(error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredPqrs = pqrs.filter(p => 
    p.asunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.radicado.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return {
    pqrs,
    categorias,
    peajes,
    loading,
    searchTerm,
    setSearchTerm,
    filteredPqrs,
    refresh: fetchData
  };
}

export function usePqrDetails(pqrId: string | null) {
  const [pqr, setPqr] = useState<Pqr | null>(null);
  const [messages, setMessages] = useState<PqrMensaje[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDetails = useCallback(async () => {
    if (!pqrId) return;
    try {
      setLoading(true);
      const [pqrData, msgData] = await Promise.all([
        pqrService.getPqrDetails(pqrId),
        pqrService.getMessages(pqrId)
      ]);
      setPqr(pqrData);
      setMessages(msgData);
    } catch (error) {
      toast.error('Error al cargar detalles de la PQR');
    } finally {
      setLoading(false);
    }
  }, [pqrId]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const addMessage = async (contenido: string) => {
    if (!pqrId) return;
    try {
      const msg = await pqrService.addMessage(pqrId, contenido);
      setMessages(prev => [...prev, msg]);
      return msg;
    } catch (error) {
      toast.error('Error al enviar mensaje');
      throw error;
    }
  };

  return {
    pqr,
    messages,
    loading,
    addMessage,
    refresh: fetchDetails
  };
}
