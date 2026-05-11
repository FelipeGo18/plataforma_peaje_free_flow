import { useEffect, useState } from 'react';
import { AlertCircle, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  consumeSessionExpiredMessage,
  expireSession,
  getStoredToken,
  isTokenExpired,
  onSessionExpired,
  SESSION_EXPIRED_MESSAGE,
} from '@/lib/session';

const INTERACTION_EVENTS = ['click', 'keydown', 'pointerdown', 'touchstart', 'visibilitychange'];
const CHECK_THROTTLE_MS = 1_000;

export function SessionExpirationGate() {
  const [message, setMessage] = useState<string | null>(() => consumeSessionExpiredMessage());

  useEffect(() => {
    let lastCheck = 0;

    const validateSession = () => {
      const now = performance.now();
      if (now - lastCheck < CHECK_THROTTLE_MS) return;
      lastCheck = now;

      const token = getStoredToken();
      if (!token) return;
      if (isTokenExpired(token)) expireSession(SESSION_EXPIRED_MESSAGE);
    };

    const removeSessionListener = onSessionExpired((sessionMessage) => {
      setMessage(sessionMessage);
    });

    INTERACTION_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, validateSession, { passive: true });
    });

    validateSession();

    return () => {
      removeSessionListener();
      INTERACTION_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, validateSession);
      });
    };
  }, []);

  if (!message) return null;

  return (
    <div className="fixed inset-x-0 top-4 z-[100] flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-xl rounded-lg border border-destructive/30 bg-background/95 shadow-2xl backdrop-blur-xl p-4 flex items-start gap-3">
        <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{message}</p>
          <p className="text-xs text-muted-foreground mt-1">Por seguridad, vuelve a iniciar sesión para continuar.</p>
        </div>
        <Button size="sm" onClick={() => window.location.assign('/login')} className="shrink-0 gap-2">
          <LogIn className="size-3.5" />
          Re-autenticarse
        </Button>
      </div>
    </div>
  );
}
