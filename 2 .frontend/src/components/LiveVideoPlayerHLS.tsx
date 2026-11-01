import { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';

interface LiveVideoPlayerHLSProps {
  streamId: string;
  className?: string;
}

export function LiveVideoPlayerHLS({ streamId, className = '' }: LiveVideoPlayerHLSProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const apiBase = (import.meta.env.VITE_API_URL ?? 'http://localhost:5087/api').replace(/\/+$/, '');
  const streamBase = (import.meta.env.VITE_STREAM_BASE_URL ?? apiBase).replace(/\/+$/, '');
  
  // Si la URL del stream es distinta a la del API, la usamos directamente (como Tailscale o Jetson Directo)
  const isDirectStream = streamBase !== apiBase.replace(/\/api$/, '');
  
  const hlsUrl = isDirectStream
    ? `${streamBase}/${streamId}/index.m3u8`
    : `${apiBase}/video/hls/${streamId}/index.m3u8`;

  const initHls = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    // Limpiar instancia anterior
    hlsRef.current?.destroy();
    if (retryRef.current) clearTimeout(retryRef.current);

    if (!Hls.isSupported()) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = hlsUrl;
        video.addEventListener('loadedmetadata', () => {
          video.play().catch(console.error);
          setIsConnected(true);
          setError(null);
        });
      } else {
        setError('unsupported');
      }
      return;
    }

    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: true,
      // LL-HLS: mantiene el player pegado al borde del live
      liveSyncDurationCount: 1,
      liveMaxLatencyDurationCount: 2,
      maxLiveSyncPlaybackRate: 1.5,   // acelera para ponerse al día si se atrasa
      // buffers mínimos para live de baja latencia
      backBufferLength: 3,
      maxBufferLength: 4,
      maxMaxBufferLength: 6,
      // El proxy del backend (/api/video) es solo para el staff: lleva el token. A un stream directo
      // (Tailscale, Jetson) no se le manda.
      xhrSetup: isDirectStream ? undefined : (xhr) => {
        xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('auth_token')}`);
      },
    });
    hlsRef.current = hls;

    console.log('[HLS] Cargando URL:', hlsUrl);
    hls.loadSource(hlsUrl);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      video.play().catch(console.error);
      setIsConnected(true);
      setError(null);
      setRetrying(false);
    });

    hls.on(Hls.Events.ERROR, (_, data) => {
      if (!data.fatal) return;
      setIsConnected(false);

      if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
        // Reintento automático cada 5 segundos
        setError('network');
        setRetrying(true);
        retryRef.current = setTimeout(() => initHls(), 5000);
      } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
        hls.recoverMediaError();
      } else {
        setError('fatal');
        hls.destroy();
      }
    });
  }, [hlsUrl, isDirectStream]);

  useEffect(() => {
    initHls();
    return () => {
      hlsRef.current?.destroy();
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [initHls]);

  const ErrorPanel = ({ type }: { type: string }) => {
    const isNetwork = type === 'network';
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 z-10 p-6 text-center gap-4">
        <div className="size-12 rounded-full bg-destructive/10 flex items-center justify-center">
          <svg className="size-6 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d={isNetwork
                ? "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                : "M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"}
            />
          </svg>
        </div>

        {isNetwork ? (
          <>
            <p className="text-foreground font-semibold text-sm">Sin señal de cámara</p>
            <div className="text-left text-xs text-muted-foreground space-y-1.5 bg-muted/30 rounded-md p-4 w-full max-w-xs border border-border">
              <p className="text-foreground/80 font-medium mb-2">Verifica lo siguiente:</p>
              <p>① MediaMTX está corriendo en el servidor</p>
              <p>② La Jetson está transmitiendo el stream</p>
              <p>③ Estás conectado a Tailscale</p>
            </div>
            {retrying && (
              <p className="text-muted-foreground/60 text-xs">Reintentando conexión...</p>
            )}
            <button
              onClick={() => { setError(null); setRetrying(false); initHls(); }}
              className="text-xs bg-primary text-primary-foreground font-medium px-5 py-2 rounded-md hover:opacity-90 transition-opacity"
            >
              Reintentar ahora
            </button>
          </>
        ) : type === 'unsupported' ? (
          <p className="text-destructive text-sm font-medium">Tu navegador no soporta HLS. Usa Chrome o Edge.</p>
        ) : (
          <p className="text-destructive text-sm font-medium">Error de reproducción. Recarga la página.</p>
        )}
      </div>
    );
  };

  return (
    <div className={`relative bg-black rounded-md overflow-hidden ${className}`}>
      {error && <ErrorPanel type={error} />}

      {!isConnected && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/20 z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto mb-3" />
            <p className="text-muted-foreground text-xs font-medium">Conectando al stream...</p>
          </div>
        </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        controls
        className="w-full h-full object-cover"
      />

      {isConnected && (
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
          <div className="flex items-center gap-1.5 bg-background/80 backdrop-blur-sm px-2.5 py-1 rounded border border-border shadow-sm">
             <div className="size-2 bg-destructive rounded-full" />
             <span className="text-[10px] font-bold text-foreground tracking-tight uppercase">En Vivo</span>
          </div>
        </div>
      )}
    </div>
  );
}
