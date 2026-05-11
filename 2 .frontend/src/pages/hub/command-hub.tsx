import { useEffect, useRef, useState } from 'react';
import { authService } from '@/lib/auth';
import { ArrowDown } from 'lucide-react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import heroTollGantry from '@/assets/landing/hero-toll-gantry.png';
import heroHighway from '@/assets/cliente/hero-highway.png';
import { Spotlight } from '@/components/ui/spotlight';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    lenisInstance?: Lenis;
  }
}

// ── Sysadmin sections ──
import { UsuariosStaff } from '@/pages/sysadmin/usuarios-staff';
import { Integraciones } from '@/pages/sysadmin/integraciones';
import { Auditoria } from '@/pages/sysadmin/auditoria';
import { Parametros } from '@/pages/sysadmin/parametros';

// ── Operador sections ──
import { Transacciones } from '@/pages/operador/transacciones';
import { Infracciones } from '@/pages/operador/infracciones';
import { Reportes } from '@/pages/operador/reportes';
import { TarifasV2 as Tarifas } from '@/pages/operador/tarifas';
import { Hardware } from '@/pages/operador/hardware';
import { MonitoreoVivo } from '@/pages/operador/monitoreo-vivo';

// ── Cliente sections ──
import { Vehiculos } from '@/pages/cliente/vehiculos';
import { PagosPendientes } from '@/pages/cliente/pagos-pendientes';
import { MetodosPago } from '@/pages/cliente/metodos-pago';
import { Historial } from '@/pages/cliente/historial';
import { Pqr } from '@/pages/cliente/pqr';

/** Scroll suave a una sección por su ID, compensando la navbar fija (64px) */
export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;

  if (window.lenisInstance) {
    window.lenisInstance.scrollTo(el, { duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    return;
  }

  // fallback
  const scrollRoot = document.getElementById('landing-scroll-root');
  if (scrollRoot) {
    scrollRoot.scrollTo({ top: el.offsetTop - scrollRoot.offsetTop, behavior: 'smooth' });
    return;
  }
  
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' });
}

/** Wrapper de sección con animación de entrada via IntersectionObserver */
function Section({
  id, label, index, children,
}: {
  id: string;
  label: string;
  index: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [renderContent, setRenderContent] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          setRenderContent(true);
        }
      },
      { threshold: 0.05, rootMargin: '120% 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className="panel-section w-full py-24 md:py-32 shrink-0 border-b border-border/30 scroll-mt-16 flex flex-col"
    >
      {/* Section header */}
      <div className="flex items-center gap-4 px-6 md:px-10 pt-12 pb-6">
        <span className="text-[10px] font-mono text-muted-foreground/30 select-none w-5">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="flex-1 h-px bg-border/40" />
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-muted-foreground">
          {label}
        </p>
        <div className="flex-1 h-px bg-border/40" />
      </div>

      {/* Content with fade+slide animation */}
      <div
        className="px-6 md:px-10 transition-all duration-700 ease-out"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(24px)',
          transitionDelay: '80ms',
        }}
      >
        {renderContent ? children : <div className="h-32" />}
      </div>
    </section>
  );
}

export function CommandHub() {
  const rol = authService.getRol();
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    setMounted(true);
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = scrollRootRef.current;
    if (!root) return;

    // Inicializar Lenis para scroll suave natural (sin snap forzado)
    const lenis = new Lenis({
      wrapper: root,
      content: root.firstElementChild as HTMLElement,
      lerp: 0.07,
      wheelMultiplier: 1,
      smoothWheel: true,
    });

    window.lenisInstance = lenis;

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    const id = window.location.hash.replace('#', '');
    if (id) {
      setTimeout(() => scrollToSection(id), 200);
    }

    return () => {
      lenis.destroy();
      window.lenisInstance = undefined;
    };
  }, [mounted, rol]);

  if (!mounted) return null;

  const isStaff = rol === 'sysadmin' || rol === 'operador';

  return (
    <div
      id="landing-scroll-root"
      ref={scrollRootRef}
      className="w-full h-[calc(100vh-4rem)] overflow-y-auto overscroll-contain"
    >
      <div className="flex flex-col w-full">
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
        <section id="hero" className="relative w-full h-[calc(100vh-4rem)] bg-black border-b border-white/10 flex flex-col justify-between overflow-hidden">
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

          {/* Scroll hint */}
          <div className="flex items-center gap-3 mt-10 relative z-10">
            <div className="flex-1 h-px bg-white/15" />
            <span className="text-[9px] font-mono uppercase tracking-[0.4em] text-white/35">Desplázate para explorar</span>
            <ArrowDown className="size-3.5 text-white/35 animate-bounce" />
          </div>
          </div>
        </section>
      )}

      {/* ── HERO: Cliente ── */}
      {rol === 'cliente' && (
        <section id="hero" className="relative w-full h-[calc(100vh-4rem)] bg-black border-b border-white/10 flex flex-col justify-end overflow-hidden">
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
          <div className="flex items-center gap-3 relative z-10">
            <div className="flex-1 h-px bg-white/15" />
            <span className="text-[9px] font-mono uppercase tracking-[0.4em] text-white/35">Desplázate para explorar</span>
            <ArrowDown className="size-3.5 text-white/35 animate-bounce" />
          </div>
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════
          SYSADMIN — todas las secciones
      ══════════════════════════════════════════ */}
      {rol === 'sysadmin' && (
        <>
          <Section id="transacciones"  label="Transacciones"  index={0}><Transacciones /></Section>
          <Section id="infracciones"   label="Infracciones"   index={1}><Infracciones /></Section>
          <Section id="tarifas"        label="Tarifas"        index={2}><Tarifas /></Section>
          <Section id="reportes"       label="Reportes"       index={3}><Reportes /></Section>
          <Section id="monitoreo-vivo" label="Monitoreo Vivo" index={4}><MonitoreoVivo /></Section>
          <Section id="hardware"       label="Hardware"       index={5}><Hardware /></Section>
          <Section id="usuarios-staff" label="Usuarios Staff" index={6}><UsuariosStaff /></Section>
          <Section id="parametros"     label="Configuración"  index={7}><Parametros /></Section>
          <Section id="integraciones"  label="Integraciones"  index={8}><Integraciones /></Section>
          <Section id="auditoria"      label="Auditoría"      index={9}><Auditoria /></Section>
          <Section id="vehiculos"      label="Vehículos (Clientes)" index={10}><Vehiculos /></Section>
          <Section id="pagos-pendientes" label="Pagos Pendientes" index={11}><PagosPendientes /></Section>
          <Section id="metodos-pago"   label="Métodos de Pago" index={12}><MetodosPago /></Section>
          <Section id="historial"      label="Historial"      index={13}><Historial /></Section>
          <Section id="pqr"            label="PQR"            index={14}><Pqr /></Section>
        </>
      )}

      {/* ══════════════════════════════════════════
          OPERADOR — secciones operativas
      ══════════════════════════════════════════ */}
      {rol === 'operador' && (
        <>
          <Section id="transacciones"  label="Transacciones"  index={0}><Transacciones /></Section>
          <Section id="infracciones"   label="Infracciones"   index={1}><Infracciones /></Section>
          <Section id="tarifas"        label="Tarifas"        index={2}><Tarifas /></Section>
          <Section id="reportes"       label="Reportes"       index={3}><Reportes /></Section>
          <Section id="monitoreo-vivo" label="Monitoreo Vivo" index={4}><MonitoreoVivo /></Section>
          <Section id="hardware"       label="Hardware"       index={5}><Hardware /></Section>
        </>
      )}

      {/* ══════════════════════════════════════════
          CLIENTE — secciones personales
      ══════════════════════════════════════════ */}
      {rol === 'cliente' && (
        <>
          <Section id="vehiculos"        label="Mis Vehículos"    index={0}><Vehiculos /></Section>
          <Section id="pagos-pendientes" label="Saldo y Pagos"    index={1}><PagosPendientes /></Section>
          <Section id="metodos-pago"     label="Métodos de Pago"  index={2}><MetodosPago /></Section>
          <Section id="historial"        label="Historial"        index={3}><Historial /></Section>
          <Section id="pqr"              label="PQR"              index={4}><Pqr /></Section>
        </>
      )}

      </div>
    </div>
  );
}
