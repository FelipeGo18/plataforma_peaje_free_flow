import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Lightbulb, Info } from 'lucide-react';
import { LoginForm } from '@/components/login-form';
import { motion, AnimatePresence } from 'motion/react';

const TIPS = [
  {
    title: "Dato Curioso",
    category: "Medio Ambiente",
    text: "Al no tener que detenerte en los peajes, tu vehículo consume menos combustible y reduce significativamente las emisiones de CO2."
  },
  {
    title: "Seguridad Vial",
    category: "Prevención",
    text: "¿Sabías que los sistemas Free-Flow pueden reducir los accidentes por alcance en más de un 30% al eliminar las barreras físicas?"
  },
  {
    title: "Información Útil",
    category: "Uso del TAG",
    text: "Mantén siempre tu dispositivo TAG correctamente pegado en el parabrisas. Así garantizas una lectura inmediata y evitas recargos."
  },
  {
    title: "Dato Curioso",
    category: "Eficiencia",
    text: "Los pórticos leen tu placa y TAG a la velocidad normal de la autopista. ¡No necesitas bajar la velocidad al cruzar!"
  }
];

export function LoginPage() {
  const [mounted, setMounted] = useState(false);
  const [currentTip, setCurrentTip] = useState(0);

  useEffect(() => {
    setMounted(true);
    
    // Rotar tips cada 8 segundos
    const interval = setInterval(() => {
      setCurrentTip((prev) => (prev + 1) % TIPS.length);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background selection:bg-primary/30 selection:text-primary">
      
      {/* Lado Izquierdo: Formulario Minimalista */}
      <div className="relative flex flex-col justify-center px-8 sm:px-16 md:px-24 py-12">
        <div 
          className={`absolute top-8 left-8 transition-all duration-500 ease-out transform ${
            mounted ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
          }`}
        >
          <Link 
            to="/" 
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150 py-2 group"
          >
            <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform duration-150 ease-out" />
            <span>Volver al inicio</span>
          </Link>
        </div>

        <div className="w-full max-w-sm mx-auto mt-12 lg:mt-0">
          <LoginForm />
        </div>
      </div>

      {/* Lado Derecho: Carrusel de Tips y Contexto Visual */}
      <div className="hidden lg:flex flex-col justify-center items-center p-12 bg-black relative border-l border-border/50 overflow-hidden">
        
        {/* Imagen de Peaje Free Flow (Background) */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-screen"
          style={{ backgroundImage: 'url(/bg-login.png)' }}
        />

        {/* Gradientes para oscurecer el fondo y dar legibilidad a la tarjeta */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          className="w-full max-w-md relative z-10"
        >
          {/* Tarjeta de Tips dinámica */}
          <div className="bg-background/95 backdrop-blur-md border border-border/50 p-8 rounded-sm shadow-2xl relative min-h-[250px] flex flex-col justify-between">
            <div className="absolute -top-3 -left-3 bg-primary text-primary-foreground p-2 rounded-sm shadow-lg">
              <Lightbulb className="size-5" />
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTip}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="flex-1 flex flex-col"
              >
                <div className="flex gap-2 mb-6 ml-4">
                  <span className="bg-primary/10 text-primary px-2 py-1 text-xs font-mono uppercase tracking-wider rounded-sm">
                    {TIPS[currentTip].category}
                  </span>
                </div>

                <p className="text-xl leading-relaxed text-foreground mb-6 font-medium">
                  "{TIPS[currentTip].text}"
                </p>
                
                <div className="flex items-center gap-4 mt-auto">
                  <div className="size-10 bg-muted/80 rounded-sm flex items-center justify-center border border-border/50">
                    <Info className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">
                      {TIPS[currentTip].title}
                    </h4>
                    <p className="text-xs text-muted-foreground">Sistema de Autopistas Inteligentes</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Puntos indicadores del carrusel */}
            <div className="absolute bottom-4 right-8 flex gap-2">
              {TIPS.map((_, idx) => (
                <div 
                  key={idx} 
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    currentTip === idx ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>

    </div>
  );
}
