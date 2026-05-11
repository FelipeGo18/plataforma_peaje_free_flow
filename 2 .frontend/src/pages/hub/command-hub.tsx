import { useEffect, useState } from 'react';
import { authService } from '@/lib/auth';
import { ArrowDown } from 'lucide-react';
import heroTollGantry from '@/assets/landing/hero-toll-gantry.png';
import heroHighway from '@/assets/cliente/hero-highway.png';
import { Spotlight } from '@/components/ui/spotlight';

export function CommandHub() {
  const rol = authService.getRol();
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    setMounted(true);
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!mounted) return null;

  const isStaff = rol === 'sysadmin' || rol === 'operador';

  return (
    <div className="w-full h-[calc(100vh-4rem)] overflow-hidden">
      <div className="flex flex-col w-full h-full">
        <style>{`
          @keyframes heroDrift {
            0% { transform: perspective(1200px) rotateX(0deg) rotateY(-3deg) scale(1.08) translate3d(-1.5%, 0, 0); }
            100% { transform: perspective(1200px) rotateX(1.5deg) rotateY(3deg) scale(1.15) translate3d(1.5%, -1%, 0); }
          }
          @keyframes lightSweep {
            0% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
            35% { opacity: 0.22; }
            70% { opacity: 0.08; }
            100% { transform: translateX(140%) skewX(-18deg); opacity: 0; }
          }
        `}</style>

        {/* ── HERO: Staff ── */}
        {isStaff && (
          <section id="hero" className="relative w-full h-full bg-black flex flex-col justify-between overflow-hidden">
            <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" fill="white" />
            
            <img
              src={heroTollGantry}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-75 will-change-transform"
              style={{ animation: 'heroDrift 18s ease-in-out infinite alternate' }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/35" />
            <div
              className="absolute -inset-y-12 left-0 w-1/3 bg-white/20 blur-2xl pointer-events-none"
              style={{ animation: 'lightSweep 7s ease-in-out infinite' }}
            />
            
            <div
              className="absolute inset-0 opacity-[0.07] pointer-events-none"
              style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)', backgroundSize: '42px 42px' }}
            />

            <div className="relative z-10 flex flex-col justify-between h-full px-8 md:px-12 pt-24 pb-12 pointer-events-none">
              {/* Top status bar */}
              <div className="flex items-center gap-3 relative z-10">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/55">Sistema Activo</span>
                <span className="ml-auto text-[10px] font-mono text-white/35 tabular-nums">{time.toLocaleTimeString()}</span>
              </div>

              {/* Main title + HUD */}
              <div className="flex items-end justify-between relative z-10 mt-auto">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-white/45 mb-5">
                    Zona Norte · Peaje Free Flow
                  </p>
                  <h1 className="text-6xl md:text-[10rem] font-black text-white tracking-tighter leading-none drop-shadow-2xl">
                    CENTRO<br />DE MANDO
                  </h1>
                </div>
                <div className="hidden md:flex flex-col items-end gap-5 mb-3">
                  <div className="text-right">
                    <p className="text-[9px] font-mono uppercase tracking-widest text-white/35 mb-1">Pórticos</p>
                    <p className="font-mono text-2xl leading-none text-white">4</p>
                  </div>
                  <div className="w-8 h-px bg-white/15" />
                  <div className="text-right">
                    <p className="text-[9px] font-mono uppercase tracking-widest text-white/35 mb-1">Estado IA</p>
                    <p className="font-mono text-2xl leading-none text-white">ACTIVA</p>
                  </div>
                  <div className="w-8 h-px bg-white/15" />
                  <div className="text-right">
                    <p className="text-[9px] font-mono uppercase tracking-widest text-white/35 mb-1">Rol</p>
                    <p className="font-mono text-2xl leading-none text-white uppercase">{rol}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── HERO: Cliente ── */}
        {rol === 'cliente' && (
          <section id="hero" className="relative w-full h-full bg-black flex flex-col justify-end overflow-hidden">
            <Spotlight className="-top-40 left-0 md:left-60 md:-top-20" fill="white" />
            
            <img
              src={heroHighway}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-70 will-change-transform"
              style={{ animation: 'heroDrift 20s ease-in-out infinite alternate' }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-black/20" />
            <div
              className="absolute inset-0 opacity-[0.06] pointer-events-none"
              style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)', backgroundSize: '42px 42px' }}
            />
            <div className="relative z-10 flex flex-col justify-end h-full px-8 md:px-12 pt-24 pb-12 pointer-events-none">
              <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-white/45 mb-5 relative z-10">
                Bienvenido de vuelta
              </p>
              <h1 className="text-6xl md:text-[9rem] font-black tracking-tighter text-white leading-none mb-10 relative z-10 drop-shadow-2xl">
                Mi Panel
              </h1>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
