import * as React from 'react';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, Lightbulb, Info, Loader2, AlertCircle } from 'lucide-react';
import { authService } from '@/lib/auth';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

const TIPS = [
  {
    title: "Comunidad Inteligente",
    category: "Bienvenido",
    text: "Al registrarte, te unes a la nueva generación de conductores que cruzan los peajes sin detenerse."
  },
  {
    title: "Seguridad Vial",
    category: "Prevención",
    text: "¿Sabías que los sistemas Free-Flow pueden reducir los accidentes por alcance en más de un 30% al eliminar las barreras físicas?"
  },
  {
    title: "Dato Curioso",
    category: "Medio Ambiente",
    text: "Al no tener que detenerte en los peajes, tu vehículo consume menos combustible y reduce significativamente las emisiones de CO2."
  }
];

// Input component copiado para mantener el diseño
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm transition-colors duration-150',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export function Register() {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [currentTip, setCurrentTip] = useState(0);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      setCurrentTip((prev) => (prev + 1) % TIPS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const response = await authService.register(email, password)
      // Guardar token y redirigir al inicio
      if (response.token) {
        localStorage.setItem('auth_token', response.token)
        localStorage.setItem('user_id', response.userId)
        localStorage.setItem('user_email', response.email)
        if (response.rol) localStorage.setItem('user_rol', response.rol)
        window.location.href = '/'
      } else {
        setSuccess(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar')
    } finally {
      setLoading(false)
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background selection:bg-primary/30 selection:text-primary overflow-hidden">
      
      {/* Lado Izquierdo: Carrusel de Tips y Contexto Visual (Invertido respecto al login) */}
      <motion.div 
        initial={{ x: "-100%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col justify-center items-center p-12 bg-black relative border-r border-border/50 overflow-hidden order-2 lg:order-1"
      >
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-screen"
          style={{ backgroundImage: 'url(/bg-login.avif)' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-l from-black/50 to-transparent pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
          className="w-full max-w-md relative z-10"
        >
          <div className="bg-background/95 backdrop-blur-md border border-border/50 p-8 rounded-sm shadow-2xl relative min-h-[250px] flex flex-col justify-between">
            <div className="absolute -top-3 -left-3 bg-primary text-primary-foreground p-2 rounded-sm shadow-lg">
              <Lightbulb className="size-5" />
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTip}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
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
      </motion.div>

      {/* Lado Derecho: Formulario de Registro */}
      <motion.div 
        initial={{ x: "100%", opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col justify-center px-8 sm:px-16 md:px-24 py-12 order-1 lg:order-2"
      >
        <div className={`absolute top-8 left-8 transition-all duration-500 ease-out transform ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}>
          <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-150 py-2 group">
            <ArrowLeft className="size-4 group-hover:-translate-x-1 transition-transform duration-150 ease-out" />
            <span>Volver al inicio</span>
          </Link>
        </div>

        <div className="w-full max-w-sm mx-auto mt-12 lg:mt-0">
          {success ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="flex justify-center mb-6">
                <div className="size-16 bg-green-500/10 rounded-full flex items-center justify-center">
                  <svg className="size-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <h2 className="text-2xl font-bold mb-3">¡Cuenta creada exitosamente!</h2>
              <p className="text-muted-foreground mb-6">
                Hemos enviado un correo de confirmación a <strong>{email}</strong>.<br />
                Revisa tu bandeja de entrada y sigue las instrucciones para activar tu cuenta.
              </p>
              <div className="bg-muted/50 p-4 rounded-sm mb-6 text-sm text-muted-foreground">
                <p className="font-medium text-foreground mb-1">¿No recibiste el correo?</p>
                <p>Revisa tu carpeta de spam o correos no deseados.</p>
              </div>
              <Button
                onClick={() => navigate('/login')}
                className="w-full h-11 font-semibold"
              >
                Ir al inicio de sesión
              </Button>
            </motion.div>
          ) : (
            <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
              className='flex flex-col gap-5'
            >
              <div className="flex flex-col gap-2 mb-2">
                <div className="flex items-center gap-3 cursor-default">
                  <div className="size-9 bg-primary flex items-center justify-center rounded-sm shadow-sm">
                    <span className="text-primary-foreground font-bold text-sm font-mono">FF</span>
                  </div>
                  <span className="font-bold uppercase tracking-widest text-xl text-foreground">Free-Flow</span>
                </div>
                <p className='text-sm text-muted-foreground mt-2'>
                  Crea una cuenta para acceder a la plataforma
                </p>
              </div>

              <div className={`transition-all duration-200 ease-out overflow-hidden ${error ? 'max-h-24 opacity-100 mb-2 scale-100' : 'max-h-0 opacity-0 mb-0 scale-[0.95]'}`}>
                {error && (
                  <div className="rounded-sm bg-destructive/10 border border-destructive/20 p-4 flex items-start gap-3">
                    <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
                    <p className="text-sm text-destructive font-medium">{error}</p>
                  </div>
                )}
              </div>

              <div className='grid gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='email'>Correo Electrónico</Label>
                  <Input
                    id='email'
                    type='email'
                    placeholder='tu@email.com'
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='password'>Contraseña</Label>
                  <Input
                    id='password'
                    type='password'
                    placeholder='••••••••'
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                type='submit' 
                className='w-full h-11 mt-2 font-semibold transition-transform duration-200 ease-out active:scale-[0.98]'
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-5 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  'Crear Cuenta'
                )}
              </Button>

              <p className='text-sm text-muted-foreground text-center mt-4'>
                ¿Ya tienes cuenta?{' '}
                <Link to="/login" className='font-semibold text-primary underline underline-offset-4'>
                  Inicia sesión aquí
                </Link>
              </p>
            </motion.div>
          </form>
          )}
        </div>
      </motion.div>

    </div>
  );
}
