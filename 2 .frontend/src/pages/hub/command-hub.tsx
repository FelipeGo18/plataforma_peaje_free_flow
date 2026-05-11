import { useEffect, useState } from 'react';
import { authService } from '@/lib/auth';
import heroTollGantry from '@/assets/landing/hero-toll-gantry.png';
import heroHighway from '@/assets/cliente/hero-highway.png';

export function CommandHub() {
  const rol = authService.getRol();
  const email = localStorage.getItem("user_email") || "Usuario";
  const username = email.split('@')[0];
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
    <div className="w-full h-[calc(100vh-4rem)] overflow-hidden bg-[#faf9f6] dark:bg-[#0a0a0a]">
      <div className="flex flex-col w-full h-full">
        <style>{`
          @keyframes fadeSlideUp {
            from { opacity: 0; transform: translateY(16px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .stagger-1 { animation: fadeSlideUp 0.8s cubic-bezier(0.23, 1, 0.32, 1) forwards; opacity: 0; animation-delay: 0ms; }
          .stagger-2 { animation: fadeSlideUp 0.8s cubic-bezier(0.23, 1, 0.32, 1) forwards; opacity: 0; animation-delay: 80ms; }
          .stagger-3 { animation: fadeSlideUp 0.8s cubic-bezier(0.23, 1, 0.32, 1) forwards; opacity: 0; animation-delay: 160ms; }
        `}</style>

        {/* ── HERO: Staff ── */}
        {isStaff && (
          <section id="hero" className="relative w-full h-full flex flex-col justify-between overflow-hidden">
            <img
              src={heroTollGantry}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-30 dark:opacity-50"
            />
            
            {/* Base gradients for dark/light left side */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#faf9f6] via-[#faf9f6]/40 dark:from-[#0a0a0a] dark:via-[#0a0a0a]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-[#faf9f6]/20 dark:from-[#0a0a0a] dark:via-transparent to-transparent" />

            {/* Grid background */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

            {/* Faint light ray - hidden in light mode because a dark smudge looks dirty */}
            <div className="hidden dark:block absolute -top-[20%] left-[10%] w-[60%] h-[140%] bg-white/[0.05] blur-[90px] rounded-full pointer-events-none transform -skew-x-12" />

            <div className="relative z-10 flex flex-col justify-end h-full px-8 md:px-16 pt-20 pb-16 pointer-events-none">
              {/* Main title & Info */}
              <div className="flex items-end justify-between relative z-10 mt-auto w-full">
                <div className="stagger-1">
                  <h1 className="text-5xl md:text-[6.5rem] font-bold text-zinc-900 dark:text-white tracking-tight leading-[0.95]">
                    Centro de<br />Mando
                  </h1>
                </div>

                {/* Right Panel: Time & User */}
                <div className="hidden md:flex flex-col items-end gap-8 mb-2 stagger-2">
                  {/* Creative Time Display */}
                  <div className="text-right">
                    <div className="text-5xl md:text-6xl font-light tracking-tighter text-zinc-900 dark:text-white tabular-nums flex items-baseline gap-1 justify-end">
                      {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      <span className="text-xl md:text-2xl text-zinc-500 font-medium tracking-normal">
                        {time.toLocaleTimeString([], { second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs font-medium uppercase tracking-[0.15em] text-zinc-500 mt-2">
                      {time.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                  </div>
                  
                  <div className="w-16 h-px bg-black/10 dark:bg-white/10" />
                  
                  {/* Creative User Widget */}
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500 mb-1">
                        Sesión Activa
                      </p>
                      <p className="text-2xl font-medium tracking-tight text-zinc-900 dark:text-white capitalize">
                        {username}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── HERO: Cliente ── */}
        {rol === 'cliente' && (
          <section id="hero" className="relative w-full h-full flex flex-col justify-between overflow-hidden">
            <img
              src={heroHighway}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-30 dark:opacity-50"
            />
            
            {/* Base gradients for dark/light left side */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#faf9f6] via-[#faf9f6]/40 dark:from-[#0a0a0a] dark:via-[#0a0a0a]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-[#faf9f6]/20 dark:from-[#0a0a0a] dark:via-transparent to-transparent" />

            {/* Grid background */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

            {/* Faint light ray - hidden in light mode */}
            <div className="hidden dark:block absolute -top-[20%] left-[10%] w-[60%] h-[140%] bg-white/[0.05] blur-[90px] rounded-full pointer-events-none transform -skew-x-12" />
            
            <div className="relative z-10 flex flex-col justify-end h-full px-8 md:px-16 pt-20 pb-16 pointer-events-none">
              {/* Main title & Info */}
              <div className="flex items-end justify-between relative z-10 mt-auto w-full">
                <div className="stagger-1">
                  <h1 className="text-5xl md:text-[6.5rem] font-bold tracking-tight text-zinc-900 dark:text-white leading-[0.95]">
                    Mi Panel
                  </h1>
                </div>

                {/* Right Panel: Time & User */}
                <div className="hidden md:flex flex-col items-end gap-8 mb-2 stagger-2">
                  {/* Creative Time Display */}
                  <div className="text-right">
                    <div className="text-5xl md:text-6xl font-light tracking-tighter text-zinc-900 dark:text-white tabular-nums flex items-baseline gap-1 justify-end">
                      {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      <span className="text-xl md:text-2xl text-zinc-500 font-medium tracking-normal">
                        {time.toLocaleTimeString([], { second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs font-medium uppercase tracking-[0.15em] text-zinc-500 mt-2">
                      {time.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                  </div>
                  
                  <div className="w-16 h-px bg-black/10 dark:bg-white/10" />
                  
                  {/* Creative User Widget */}
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500 mb-1">
                        Titular
                      </p>
                      <p className="text-2xl font-medium tracking-tight text-zinc-900 dark:text-white capitalize">
                        {username}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
