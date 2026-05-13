import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowLeft, Lightbulb, Info } from 'lucide-react';
import { LoginForm } from '@/components/login-form';
import { RegisterForm } from '@/components/register-form';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
import heroImage from '@/assets/landing/hero-toll-gantry.avif';

const LOGIN_TIPS = [
  { title: "Dato Curioso", category: "Medio Ambiente", text: "Al no tener que detenerte en los peajes, tu vehículo consume menos combustible." },
  { title: "Seguridad Vial", category: "Prevención", text: "¿Sabías que los sistemas Free-Flow pueden reducir los accidentes por alcance?" },
];

// Curva de aceleración estilo Apple / iOS — suave con arranque fuerte
const EASE_APPLE = [0.16, 1, 0.3, 1] as const;
const PANEL_DURATION = 1.5;


export function LoginPage() {
  const location = useLocation();
  const panelRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isRegister, setIsRegister] = useState(location.pathname === '/register');
  const [currentTip, setCurrentTip] = useState(0);

  // Mouse parallax tracking para el panel de imagen
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 50, damping: 25 });
  const smoothY = useSpring(mouseY, { stiffness: 50, damping: 25 });
  const bgX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const bgY = useTransform(smoothY, [-1, 1], [-8, 8]);
  const blobLayerX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const blobLayerY = useTransform(smoothY, [-1, 1], [-4, 4]);

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setCurrentTip((prev) => (prev + 1) % LOGIN_TIPS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setIsRegister(location.pathname === '/register');
  }, [location.pathname]);

  // Tracker del mouse para el efecto de paralaje en el panel
  const handleMouseMove = (e: React.MouseEvent) => {
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    mouseX.set((e.clientX - cx) / (rect.width / 2));
    mouseY.set((e.clientY - cy) / (rect.height / 2));
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <>
      {/* Estilos CSS para los blobs orgánicos animados */}
      <style>{`
        @keyframes blobFloat1 {
          0%, 100% { transform: translate(0px, 0px) scale(1); border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
          25%       { transform: translate(30px, -25px) scale(1.05); border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }
          50%       { transform: translate(-20px, 30px) scale(0.97); border-radius: 50% 40% 60% 30% / 40% 70% 50% 60%; }
          75%       { transform: translate(25px, 15px) scale(1.03); border-radius: 40% 60% 40% 60% / 60% 40% 70% 30%; }
        }
        @keyframes blobFloat2 {
          0%, 100% { transform: translate(0px, 0px) scale(1); border-radius: 40% 60% 70% 30% / 40% 50% 60% 50%; }
          33%       { transform: translate(-35px, 20px) scale(1.08); border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
          66%       { transform: translate(20px, -30px) scale(0.95); border-radius: 30% 70% 50% 50% / 50% 30% 70% 50%; }
        }
        @keyframes blobFloat3 {
          0%, 100% { transform: translate(0px, 0px) scale(1); border-radius: 70% 30% 50% 50% / 30% 60% 40% 70%; }
          50%       { transform: translate(15px, -20px) scale(1.06); border-radius: 40% 60% 30% 70% / 50% 40% 60% 50%; }
        }
        @keyframes driftSlow {
          0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.6; }
          50%       { transform: translateY(-18px) translateX(8px); opacity: 0.75; }
        }
        @keyframes panelGlow {
          0%, 100% { box-shadow: 0 0 60px 0 rgba(0,0,0,0.5); }
          50%       { box-shadow: 0 0 100px 10px rgba(0,0,0,0.3); }
        }
        @keyframes lightSweep {
          0%   { transform: translateX(-120%); opacity: 0; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { transform: translateX(120%); opacity: 0; }
        }
        @keyframes lightSweepRev {
          0%   { transform: translateX(120%); opacity: 0; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { transform: translateX(-120%); opacity: 0; }
        }
      `}</style>

      <div className="relative min-h-screen bg-background selection:bg-primary/30 selection:text-primary overflow-hidden flex">

        {/* ── CAPA 0: Blobs orgánicos de fondo (detrás de todo) ── */}
        {/* Solo visibles en el lado del formulario, para darle vida al fondo oscuro */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div
            className="absolute w-[500px] h-[500px] top-[-100px] left-[-100px] opacity-[0.07]"
            style={{
              background: 'hsl(var(--primary))',
              filter: 'blur(60px)',
              animation: 'blobFloat1 18s ease-in-out infinite',
            }}
          />
          <div
            className="absolute w-[400px] h-[400px] bottom-[-80px] left-[15%] opacity-[0.05]"
            style={{
              background: 'hsl(var(--primary))',
              filter: 'blur(80px)',
              animation: 'blobFloat2 22s ease-in-out infinite 3s',
            }}
          />
          <div
            className="absolute w-[300px] h-[300px] top-[40%] left-[5%] opacity-[0.04]"
            style={{
              background: 'hsl(var(--primary) / 0.6)',
              filter: 'blur(50px)',
              animation: 'blobFloat3 15s ease-in-out infinite 1.5s',
            }}
          />
        </div>

        {/* ── Botón Volver ── */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={mounted ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.5, ease: EASE_APPLE }}
          className={`absolute top-8 left-8 z-50 ${isRegister ? 'lg:text-white' : 'text-muted-foreground'} transition-colors duration-700`}
        >
          <Link to="/" className="flex items-center gap-2 text-sm hover:opacity-70 transition-opacity duration-200 py-2 group">
            <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform duration-200 ease-out" />
            <span>Volver al inicio</span>
          </Link>
        </motion.div>

        {/* ── LADO IZQUIERDO: Formulario de Login ── */}
        <motion.div
          animate={{
            opacity: isRegister ? 0 : 1,
            x: isRegister ? -20 : 0,
            pointerEvents: isRegister ? 'none' : 'auto',
          }}
          transition={{ duration: 0.45, ease: EASE_APPLE }}
          className="w-full lg:w-1/2 absolute top-0 left-0 h-full flex flex-col justify-center px-8 sm:px-16 md:px-24 py-12 z-10"
        >
          <div className="w-full max-w-sm mx-auto">
            <LoginForm onToggleToRegister={() => setIsRegister(true)} />
          </div>
        </motion.div>

        {/* ── LADO DERECHO: Formulario de Registro ── */}
        <motion.div
          animate={{
            opacity: isRegister ? 1 : 0,
            x: isRegister ? 0 : 20,
            pointerEvents: isRegister ? 'auto' : 'none',
          }}
          transition={{ duration: 0.45, ease: EASE_APPLE, delay: isRegister ? 0.2 : 0 }}
          className="w-full lg:w-1/2 absolute top-0 right-0 h-full flex flex-col justify-center px-8 sm:px-16 md:px-24 py-12 z-10"
        >
          <div className="w-full max-w-sm mx-auto">
            <RegisterForm onToggleToLogin={() => setIsRegister(false)} />
          </div>
        </motion.div>

        {/* ══════════════════════════════════════════════════
            EL GRAN PANEL DESLIZANTE — La animación principal
        ══════════════════════════════════════════════════ */}
        <motion.div
          ref={panelRef}
          initial={false}
          animate={{
            x: isRegister ? '0%' : '100%',
            borderTopRightRadius: isRegister ? '0px' : '40px',
            borderBottomRightRadius: isRegister ? '0px' : '40px',
            borderTopLeftRadius: isRegister ? '40px' : '0px',
            borderBottomLeftRadius: isRegister ? '40px' : '0px',
          }}
          transition={{ duration: PANEL_DURATION, ease: EASE_APPLE }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="hidden lg:flex absolute top-0 left-0 w-1/2 h-full flex-col justify-center items-center p-12 bg-black overflow-hidden z-30"
          style={{
            boxShadow: '0 0 80px 20px rgba(0,0,0,0.6)',
            animation: 'panelGlow 6s ease-in-out infinite',
          }}
        >
          {/* ── Capa 1: Imagen de fondo con paralaje suave ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={isRegister ? 'bg-register' : 'bg-login'}
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{ opacity: 0.65, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 1.4, ease: 'easeInOut' }}
              style={{ backgroundImage: `url(${isRegister ? heroImage : '/bg-login.avif'})`, x: bgX, y: bgY }}
              className="absolute inset-0 bg-cover bg-center will-change-transform"
            />
          </AnimatePresence>

          {/* ── Capa 2: Blobs orgánicos DENTRO del panel (paralaje medio) ── */}
          <motion.div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{ x: blobLayerX, y: blobLayerY }}
          >
            <div
              className="absolute w-96 h-96 bottom-[-60px] right-[-60px] opacity-30"
              style={{
                background: 'hsl(var(--primary) / 0.5)',
                filter: 'blur(70px)',
                animation: 'blobFloat1 20s ease-in-out infinite 2s',
              }}
            />
            <div
              className="absolute w-72 h-72 top-[-40px] right-[10%] opacity-20"
              style={{
                background: 'hsl(var(--primary) / 0.3)',
                filter: 'blur(50px)',
                animation: 'blobFloat3 16s ease-in-out infinite',
              }}
            />
          </motion.div>

          {/* ── Capa 3: Gradientes de legibilidad ── */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />

          {/* ── Capa 4: Contenido del panel (paralaje lento, estático) ── */}
          <AnimatePresence mode="wait">
            {!isRegister ? (
              /* —— PANEL LOGIN: Tarjeta de tips —— */
              <motion.div
                key="login-tips"
                initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -30, filter: 'blur(8px)' }}
                transition={{ duration: 0.55, ease: EASE_APPLE }}
                className="w-full max-w-md relative z-10"
              >
                <motion.div
                  whileHover={{ scale: 1.02, y: -4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  className="bg-background/90 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl relative min-h-[250px] flex flex-col justify-between"
                >
                  <motion.div
                    whileHover={{ rotate: 10, scale: 1.1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="absolute -top-4 -left-4 bg-primary text-primary-foreground p-3 rounded-xl shadow-lg"
                  >
                    <Lightbulb className="size-5" />
                  </motion.div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`log-${currentTip}`}
                      initial={{ opacity: 0, x: 15, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, x: -15, filter: 'blur(4px)' }}
                      transition={{ duration: 0.45, ease: EASE_APPLE }}
                      className="flex-1 flex flex-col mt-3"
                    >
                      <div className="flex mb-6 ml-4">
                        <span className="bg-primary/15 text-primary px-3 py-1 text-xs font-bold uppercase tracking-widest rounded-full border border-primary/20">
                          {LOGIN_TIPS[currentTip % LOGIN_TIPS.length].category}
                        </span>
                      </div>
                      <p className="text-xl leading-relaxed text-foreground mb-6 font-medium">
                        "{LOGIN_TIPS[currentTip % LOGIN_TIPS.length].text}"
                      </p>
                      <div className="flex items-center gap-4 mt-auto">
                        <div className="size-10 bg-muted/60 rounded-full flex items-center justify-center border border-border/40 backdrop-blur-sm">
                          <Info className="size-4 text-muted-foreground" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">
                            {LOGIN_TIPS[currentTip % LOGIN_TIPS.length].title}
                          </h4>
                          <p className="text-xs text-muted-foreground">Sistema Inteligente</p>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="absolute bottom-5 right-8 flex gap-2">
                    {LOGIN_TIPS.map((_, idx) => (
                      <motion.div
                        key={idx}
                        animate={{
                          width: (currentTip % LOGIN_TIPS.length) === idx ? 24 : 6,
                          opacity: (currentTip % LOGIN_TIPS.length) === idx ? 1 : 0.3,
                        }}
                        transition={{ duration: 0.4, ease: EASE_APPLE }}
                        className="h-1.5 rounded-full bg-primary"
                      />
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              /* —— PANEL REGISTER: Highway light trails —— */
              <motion.div
                key="register-highway"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: EASE_APPLE }}
                className="absolute inset-0 z-10 pointer-events-none overflow-hidden"
              >
                {/* Perspectiva de autopista nocturna: trazos de luz cruzando el panel */}
                {/* Línea central divisoria de autopista (perspectiva) */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/5 -translate-x-1/2" />

                {/* TRAZOS BLANCOS: faros delanteros (viajan de izq a der, simulan la dirección de entrada al peaje) */}
                {[
                  { top: '28%', width: 260, height: 2, delay: '0s',   dur: '3.8s', opacity: 0.55, blur: 4 },
                  { top: '31%', width: 180, height: 1, delay: '1.4s', dur: '4.2s', opacity: 0.30, blur: 2 },
                  { top: '44%', width: 300, height: 2, delay: '0.7s', dur: '3.4s', opacity: 0.60, blur: 5 },
                  { top: '47%', width: 140, height: 1, delay: '2.2s', dur: '4.6s', opacity: 0.25, blur: 2 },
                  { top: '60%', width: 220, height: 2, delay: '1.8s', dur: '3.6s', opacity: 0.50, blur: 4 },
                  { top: '63%', width: 160, height: 1, delay: '0.3s', dur: '5.0s', opacity: 0.20, blur: 2 },
                  { top: '72%', width: 280, height: 3, delay: '2.6s', dur: '3.2s', opacity: 0.45, blur: 6 },
                ].map((s, i) => (
                  <div
                    key={`white-${i}`}
                    className="absolute rounded-full"
                    style={{
                      top: s.top,
                      left: 0,
                      width: s.width,
                      height: s.height,
                      opacity: s.opacity,
                      filter: `blur(${s.blur}px)`,
                      background: 'linear-gradient(to right, transparent, #ffffff, transparent)',
                      animation: `lightSweep ${s.dur} ease-in-out infinite`,
                      animationDelay: s.delay,
                    }}
                  />
                ))}

                {/* TRAZOS NARANJAS: luces traseras (viajan de der a izq, autos que ya cruzaron el pórtico) */}
                {[
                  { top: '30%', width: 200, height: 2, delay: '0.5s', dur: '4.0s', opacity: 0.65, blur: 5 },
                  { top: '46%', width: 150, height: 1, delay: '2.0s', dur: '3.5s', opacity: 0.40, blur: 3 },
                  { top: '62%', width: 240, height: 2, delay: '1.1s', dur: '4.4s', opacity: 0.55, blur: 5 },
                  { top: '74%', width: 120, height: 1, delay: '3.0s', dur: '3.8s', opacity: 0.30, blur: 2 },
                ].map((s, i) => (
                  <div
                    key={`orange-${i}`}
                    className="absolute rounded-full"
                    style={{
                      top: s.top,
                      right: 0,
                      width: s.width,
                      height: s.height,
                      opacity: s.opacity,
                      filter: `blur(${s.blur}px)`,
                      background: 'linear-gradient(to left, transparent, hsl(var(--primary)), transparent)',
                      animation: `lightSweepRev ${s.dur} ease-in-out infinite`,
                      animationDelay: s.delay,
                    }}
                  />
                ))}

                {/* Gradiente oscuro en la parte inferior para dar sensación de asfalto */}
                <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />

                {/* Tagline centrado */}
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.0, ease: EASE_APPLE, delay: 0.5 }}
                  className="absolute bottom-14 left-0 right-0 text-center text-white/35 text-[11px] font-bold uppercase tracking-[0.3em]"
                >
                  Cruza sin detenerte
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </div>
    </>
  );
}
