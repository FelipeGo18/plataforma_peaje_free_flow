import { useEffect, useRef, useState } from 'react';

export type EstadoVideo = 'conectando' | 'en_vivo' | 'sin_senal';

const REINTENTO_MS = 3000;
const ICE_MAX_MS = 2000;
/** Si la conexión no llega a `connected` en este tiempo, se reintenta. */
const CONEXION_MAX_MS = 10000;

function esperarIce(pc: RTCPeerConnection): Promise<void> {
  return new Promise((resolver) => {
    if (pc.iceGatheringState === 'complete') {
      resolver();
      return;
    }
    const limite = setTimeout(finalizar, ICE_MAX_MS);
    function finalizar() {
      clearTimeout(limite);
      pc.removeEventListener('icegatheringstatechange', alCambiar);
      resolver();
    }
    function alCambiar() {
      if (pc.iceGatheringState === 'complete') finalizar();
    }
    pc.addEventListener('icegatheringstatechange', alCambiar);
  });
}

/**
 * Cliente WHEP mínimo (sin librerías) para MediaMTX. Pensado para LAN/Tailscale,
 * por eso el `RTCPeerConnection` no usa iceServers.
 *
 * Devuelve el `ref` que se debe poner en un `<video autoPlay muted playsInline>`
 * y el estado de la conexión. Reintenta cada 3 s si falla o se cae, y cierra el
 * peer al desmontar. Sin `url` no hace nada.
 */
export function usePorticoWhep(url: string | undefined) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [estado, setEstado] = useState<EstadoVideo>(url ? 'conectando' : 'sin_senal');

  useEffect(() => {
    if (!url) return;
    const elementoVideo = videoRef.current;

    let cancelado = false;
    let pc: RTCPeerConnection | null = null;
    let abortar: AbortController | null = null;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    let vigilante: ReturnType<typeof setTimeout> | undefined;

    const cerrar = () => {
      clearTimeout(vigilante);
      abortar?.abort();
      abortar = null;
      if (pc) {
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.close();
        pc = null;
      }
    };

    const reintentar = () => {
      if (cancelado) return;
      cerrar();
      setEstado('sin_senal');
      clearTimeout(temporizador);
      temporizador = setTimeout(conectar, REINTENTO_MS);
    };

    async function conectar() {
      if (cancelado) return;
      setEstado('conectando');
      const actual = new RTCPeerConnection();
      pc = actual;
      const controlador = new AbortController();
      abortar = controlador;

      actual.addTransceiver('video', { direction: 'recvonly' });

      actual.ontrack = (evento) => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = evento.streams[0] ?? new MediaStream([evento.track]);
        void video.play().catch(() => {
          /* autoplay bloqueado: el video está silenciado, no debería ocurrir */
        });
      };

      actual.onconnectionstatechange = () => {
        if (cancelado || pc !== actual) return;
        const estadoPeer = actual.connectionState;
        if (estadoPeer === 'connected') {
          clearTimeout(vigilante);
          setEstado('en_vivo');
        } else if (estadoPeer === 'failed' || estadoPeer === 'disconnected') {
          reintentar();
        }
      };

      try {
        const oferta = await actual.createOffer();
        await actual.setLocalDescription(oferta);
        await esperarIce(actual);
        if (cancelado || pc !== actual) return;

        const respuesta = await fetch(url as string, {
          method: 'POST',
          headers: { 'Content-Type': 'application/sdp' },
          body: actual.localDescription?.sdp ?? oferta.sdp ?? '',
          signal: controlador.signal,
        });
        if (respuesta.status !== 201 && !respuesta.ok) {
          throw new Error(`WHEP respondió ${respuesta.status}`);
        }
        const sdp = await respuesta.text();
        if (cancelado || pc !== actual) return;
        await actual.setRemoteDescription({ type: 'answer', sdp });

        vigilante = setTimeout(() => {
          if (!cancelado && pc === actual && actual.connectionState !== 'connected') reintentar();
        }, CONEXION_MAX_MS);
      } catch {
        if (cancelado || pc !== actual) return;
        reintentar();
      }
    }

    void conectar();

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
      cerrar();
      if (elementoVideo) elementoVideo.srcObject = null;
    };
  }, [url]);

  return { videoRef, estado };
}
