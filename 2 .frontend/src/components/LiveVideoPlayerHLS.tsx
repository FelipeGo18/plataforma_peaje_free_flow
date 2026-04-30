import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

interface LiveVideoPlayerHLSProps {
  streamId: string;
  className?: string;
}

export function LiveVideoPlayerHLS({ streamId, className = '' }: LiveVideoPlayerHLSProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // HLS URL from MediaMTX — base URL configured via VITE_STREAM_BASE_URL in .env
    const base = import.meta.env.VITE_STREAM_BASE_URL ?? 'http://localhost:8888';
    const hlsUrl = `${base}/${streamId}/index.m3u8`;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      });

      hls.loadSource(hlsUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(console.error);
        setIsConnected(true);
        setError(null);
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          setIsConnected(false);
          setError('Error en stream HLS');
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              break;
          }
        }
      });

      return () => {
        hls.destroy();
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      video.src = hlsUrl;
      video.addEventListener('loadedmetadata', () => {
        video.play().catch(console.error);
        setIsConnected(true);
      });
    } else {
      setError('HLS no soportado en este navegador');
    }
  }, [streamId]);

  return (
    <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-900/20 z-10">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {!isConnected && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-gray-400 text-sm">Conectando al stream HLS...</p>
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
        <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded flex items-center gap-2 z-10">
          <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
          EN VIVO HLS
        </div>
      )}
    </div>
  );
}
