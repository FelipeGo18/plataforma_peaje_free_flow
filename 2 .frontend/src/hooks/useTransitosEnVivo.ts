import { useEffect, useState } from 'react';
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

  useEffect(() => {
    let activo = true;

    transitosService
      .getAll({ pageSize: 200 })
      .then((data) => {
        if (!activo) return;
        setTransitos(data.slice(0, maxItems));
        setTotalHoy(data.filter((t) => esDeHoy(t.timestamp)).length);
      })
      .catch(() => activo && setError('No se pudo cargar el historial de tránsitos.'));

    const hub = crearConexionTransitos();

    hub.on(EVENTO_NUEVO_TRANSITO, (t: Transito) => {
      setTransitos((prev) => (prev.some((x) => x.id === t.id) ? prev : [t, ...prev].slice(0, maxItems)));
      if (esDeHoy(t.timestamp)) setTotalHoy((n) => n + 1);
    });
    hub.onreconnecting(() => setConexion('reconectando'));
    hub.onreconnected(async () => {
      setConexion('conectado');
      await hub.invoke(METODO_UNIRSE_OPERADORES);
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
  }, [maxItems]);

  return { transitos, totalHoy, conexion, error };
}
