import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowLeft, Lightbulb, Info } from 'lucide-react';
import { LoginForm } from '@/components/login-form';
import { RegisterForm } from '@/components/register-form';
import { motion, AnimatePresence } from 'motion/react';
import heroImage from '@/assets/landing/hero-toll-gantry.png';

const LOGIN_TIPS = [
  { title: "Dato Curioso", category: "Medio Ambiente", text: "Al no tener que detenerte en los peajes, tu vehículo consume menos combustible." },
  { title: "Seguridad Vial", category: "Prevención", text: "¿Sabías que los sistemas Free-Flow pueden reducir los accidentes por alcance?" },
];

const REGISTER_TIPS = [
  { title: "Comunidad Inteligente", category: "Bienvenido", text: "Únete a la nueva generación de conductores que cruzan sin detenerse." },
  { title: "Eficiencia", category: "Tiempo", text: "Ahorra tiempo valioso en cada trayecto evitando largas filas." },
];

export function LoginPage() {
  const location = useLocation();
  const [mounted, setMounted] = useState(false);
  const [isRegister, setIsRegister] = useState(location.pathname === '/register');
  const [currentTip, setCurrentTip] = useState(0);

  const activeTips = isRegister ? REGISTER_TIPS : LOGIN_TIPS;

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setCurrentTip((prev) => (prev + 1) % activeTips.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [activeTips.length]);

  // Si cambia la ruta (por si alguien navega manualmente), actualizamos el estado
  useEffect(() => {
    setIsRegister(location.pathname === '/register');
  }, [location.pathname]);

  return (
    <div className={`min-h-screen flex ${isRegister ? 'flex-row-reverse' : 'flex-row'} bg-background selection:bg-primary/30 selection:text-primary overflow-hidden`}>
      
      {/* Formulario (Ocupa la mitad, y gracias al layout de motion, se desliza al cambiar de flex-row a flex-row-reverse) */}
      <motion.div 
        layout="position"
        transition={{ type: "spring", bounce: 0, duration: 0.9 }}
        className="relative w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-16 md:px-24 py-12 z-20 bg-background"
      >
        <div className={`absolute top-8 left-8 transition-all duration-500 ease-out transform ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'}`}>
          <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150 py-2 group">
            <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform duration-150 ease-out" />
            <span>Volver al inicio</span>
          </Link>
        </div>

        <div className="w-full max-w-sm mx-auto mt-12 lg:mt-0 relative">
          <AnimatePresence mode="wait">
            {isRegister ? (
              <motion.div
                key="register-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <RegisterForm onToggleToLogin={() => setIsRegister(false)} />
              </motion.div>
            ) : (
              <motion.div
                key="login-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <LoginForm onToggleToRegister={() => setIsRegister(true)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Imagen Visual (Ocupa la otra mitad) */}
      <motion.div 
        layout="position"
        transition={{ type: "spring", bounce: 0, duration: 0.9 }}
        className="hidden lg:flex w-1/2 flex-col justify-center items-center p-12 bg-black relative border-border/50 overflow-hidden z-10"
        style={{ borderLeftWidth: isRegister ? '0px' : '1px', borderRightWidth: isRegister ? '1px' : '0px' }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={isRegister ? 'bg-register' : 'bg-login'}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 0.6, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="absolute inset-0 bg-cover bg-center mix-blend-screen"
            style={{ backgroundImage: `url(${isRegister ? heroImage : '/bg-login.png'})` }}
          />
        </AnimatePresence>

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
        
        <motion.div 
          layout
          transition={{ type: "spring", bounce: 0, duration: 0.9 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="bg-background/95 backdrop-blur-md border border-border/50 p-8 rounded-sm shadow-2xl relative min-h-[250px] flex flex-col justify-between">
            <div className="absolute -top-3 -left-3 bg-primary text-primary-foreground p-2 rounded-sm shadow-lg">
              <Lightbulb className="size-5" />
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={isRegister ? `reg-${currentTip}` : `log-${currentTip}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex gap-2 mb-6 ml-4">
                  <span className="bg-primary/10 text-primary px-2 py-1 text-xs font-mono uppercase tracking-wider rounded-sm">
                    {activeTips[currentTip % activeTips.length].category}
                  </span>
                </div>

                <p className="text-xl leading-relaxed text-foreground mb-6 font-medium">
                  "{activeTips[currentTip % activeTips.length].text}"
                </p>
                
                <div className="flex items-center gap-4 mt-auto">
                  <div className="size-10 bg-muted/80 rounded-sm flex items-center justify-center border border-border/50">
                    <Info className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">
                      {activeTips[currentTip % activeTips.length].title}
                    </h4>
                    <p className="text-xs text-muted-foreground">Sistema de Autopistas Inteligentes</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="absolute bottom-4 right-8 flex gap-2">
              {activeTips.map((_, idx) => (
                <div 
                  key={idx} 
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    (currentTip % activeTips.length) === idx ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>

    </div>
  );
}
