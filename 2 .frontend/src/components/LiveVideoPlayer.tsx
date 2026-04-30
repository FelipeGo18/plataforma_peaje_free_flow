import { useEffect, useRef, useState } from 'react';

interface LiveVideoPlayerProps {
  streamId: string;
  className?: string;
}

export function LiveVideoPlayer({ streamId, className = '' }: LiveVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // WebRTC URL from MediaMTX
    // Stream URL from MediaMTX — base URL configured via VITE_STREAM_BASE_URL in .env
    const base = import.meta.env.VITE_STREAM_BASE_URL ?? 'http://localhost:8888';
    const webrtcUrl = `${base}/${streamId}`;

    // Load WebRTC stream
    video.src = webrtcUrl;
    
    video.addEventListener('loadstart', () => {
      setIsConnected(true);
      setError(null);
    });

    video.addEventListener('error', (e) => {
      setIsConnected(false);
      setError('Error al conectar con el stream de video');
      console.error('Video error:', e);
    });

    return () => {
      video.removeEventListener('loadstart', () => {});
      video.removeEventListener('error', () => {});
    };
  }, [streamId]);

  return (
    <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-900/20">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}
      
      {!isConnected && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-gray-400 text-sm">Conectando al stream...</p>
          </div>
        </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
      />

      {isConnected && (
        <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded flex items-center gap-2">
          <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
          EN VIVO
        </div>
      )}
    </div>
  );
}
