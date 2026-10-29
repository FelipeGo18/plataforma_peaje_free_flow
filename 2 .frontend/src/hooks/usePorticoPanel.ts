import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  parsearMensaje,
  type Caja,
  type MensajeZonaCliente,
  type PanelCuadro,
  type PanelHola,
  type PanelSnap,
} from '@/lib/portico-panel';

const RECONEXION_MS = 2000;
const MAX_SNAPS = 20;
/** El fps se refleja en la UI como máximo cada tanto para no re-renderizar a 15 Hz. */
const FPS_REFRESCO_MS = 500;

export type ConfigPanel = Pick<PanelHola, 'portico' | 'disparo' | 'sentido' | 'ancho' | 'alto'>;

export interface CuadroRecibido {
  mensaje: PanelCuadro;
  /** `performance.now()` al recibirlo. */
  recibidoEn: number;
}

interface Opciones {
  url: string | undefined;
  /** Si existe, se envía en los mensajes que manda el cliente. */
  token?: string;
  /** Se llama cuando el servidor difunde un cambio de zona (de cualquier cliente). */
  onZona?: (zona: Caja) => void;
}

/**
 * WebSocket del panel del detector. Reconecta cada 2 s.
 *
 * Los mensajes `cuadro` (~15/s) no pasan por estado de React: se guardan en
 * `cuadroRef` y el canvas los lee en su propio bucle de dibujo.
 */
export function usePorticoPanel({ url, token, onZona }: Opciones) {
  const [conectado, setConectado] = useState(false);
  const [config, setConfig] = useState<ConfigPanel | null>(null);
  const [zona, setZona] = useState<Caja | null>(null);
  const [fps, setFps] = useState<number | null>(null);
  const [snaps, setSnaps] = useState<PanelSnap[]>([]);

  const cuadroRef = useRef<CuadroRecibido | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const onZonaRef = useRef(onZona);

  useEffect(() => {
    onZonaRef.current = onZona;
  });

  useEffect(() => {
    if (!url) return;

    let cancelado = false;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    let ultimoFps = 0;

    const conectar = () => {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelado) setConectado(true);
      };

      ws.onmessage = (evento) => {
        if (typeof evento.data !== 'string') return;
        const mensaje = parsearMensaje(evento.data);
        if (!mensaje) return;

        switch (mensaje.tipo) {
          case 'hola':
            setConfig({
              portico: mensaje.portico,
              disparo: mensaje.disparo,
              sentido: mensaje.sentido,
              ancho: mensaje.ancho,
              alto: mensaje.alto,
            });
            setZona(mensaje.zona);
            setSnaps((mensaje.snaps ?? []).slice(0, MAX_SNAPS));
            break;
          case 'cuadro': {
            const ahora = performance.now();
            cuadroRef.current = { mensaje, recibidoEn: ahora };
            if (ahora - ultimoFps >= FPS_REFRESCO_MS) {
              ultimoFps = ahora;
              setFps(mensaje.fps);
            }
            break;
          }
          case 'zona':
            setZona(mensaje.zona);
            onZonaRef.current?.(mensaje.zona);
            break;
          case 'snap':
            setSnaps((previos) =>
              [mensaje, ...previos.filter((s) => s.id !== mensaje.id)].slice(0, MAX_SNAPS),
            );
            break;
          case 'error':
            toast.error(mensaje.mensaje || 'El detector devolvió un error');
            break;
        }
      };

      ws.onerror = () => ws.close();

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (cancelado) return;
        setConectado(false);
        setFps(null);
        cuadroRef.current = null;
        temporizador = setTimeout(conectar, RECONEXION_MS);
      };
    };

    conectar();

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
      const ws = wsRef.current;
      wsRef.current = null;
      ws?.close();
    };
  }, [url]);

  /** Envía una zona nueva. El servidor responde con el broadcast `zona` o con `error`. */
  const enviarZona = useCallback(
    (nueva: Caja): boolean => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        toast.error('Sin conexión con el panel del detector');
        return false;
      }
      const mensaje: MensajeZonaCliente = { tipo: 'zona', zona: nueva };
      if (token) mensaje.token = token;
      ws.send(JSON.stringify(mensaje));
      return true;
    },
    [token],
  );

  return { conectado, config, zona, fps, snaps, cuadroRef, enviarZona };
}
