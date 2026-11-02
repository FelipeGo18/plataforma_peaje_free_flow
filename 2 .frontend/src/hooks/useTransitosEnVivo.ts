import { useCallback, useEffect, useState } from 'react';
import { HubConnectionState } from '@microsoft/signalr';
import {
  crearConexionTransitos,
  EVENTO_NUEVO_TRANSITO,
  METODO_UNIRSE_OPERADORES,
  transitosService,
  type Transito,
} from '@/lib/transitos';

export type EstadoConexion = 'conectando' | 'conectado' | 'reconectando' | 'desconectado';

function esDeHoy(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

/**
 * Feed en vivo del operador: carga inicial por REST y nuevos tránsitos por SignalR (NuevoTransito).
 * Reemplaza el polling directo a Supabase.
 */
export function useTransitosEnVivo(maxItems = 40) {
  const [transitos, setTransitos] = useState<Transito[]>([]);
  const [totalHoy, setTotalHoy] = useState(0);
  const [conexion, setConexion] = useState<EstadoConexion>('conectando');
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;

    // También se llama al reconectar: los tránsitos que llegaron sin conexión no se reenvían por el hub.
    const cargar = () =>
      transitosService
        .getAll({ pageSize: 200 })
        .then((data) => {
          if (!activo) return;
          setTransitos(data.slice(0, maxItems));
          setTotalHoy(data.filter((t) => esDeHoy(t.timestamp)).length);
        })
        .catch(() => activo && setError('No se pudo cargar el historial de tránsitos.'));

    void cargar();

    const hub = crearConexionTransitos();

    hub.on(EVENTO_NUEVO_TRANSITO, (t: Transito) => {
      setTransitos((prev) => (prev.some((x) => x.id === t.id) ? prev : [t, ...prev].slice(0, maxItems)));
      if (esDeHoy(t.timestamp)) setTotalHoy((n) => n + 1);
    });
    hub.onreconnecting(() => activo && setConexion('reconectando'));
    hub.onreconnected(async () => {
      await hub.invoke(METODO_UNIRSE_OPERADORES);
      if (!activo) return;
      setConexion('conectado');
      setError(null);
      void cargar();
    });
    hub.onclose(() => activo && setConexion('desconectado'));

    hub
      .start()
      .then(() => hub.invoke(METODO_UNIRSE_OPERADORES))
      .then(() => activo && setConexion('conectado'))
      .catch(() => {
        if (!activo) return;
        setConexion('desconectado');
        setError('Sin conexión al feed en vivo.');
      });

    return () => {
      activo = false;
      if (hub.state !== HubConnectionState.Disconnected) void hub.stop();
    };
  }, [maxItems, intento]);

  /** Cierra la conexión actual y vuelve a cargar y conectar desde cero. */
  const reintentar = useCallback(() => {
    setConexion('conectando');
    setError(null);
    setIntento((n) => n + 1);
  }, []);

  return { transitos, totalHoy, conexion, error, reintentar };
}
