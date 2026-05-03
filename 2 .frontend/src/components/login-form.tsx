'use client';
import * as React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { motion } from 'motion/react';
import { authService } from '@/lib/auth';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm transition-colors duration-150 [&:-webkit-autofill]:bg-background [&:-webkit-autofill]:text-foreground [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_hsl(var(--background))_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:hsl(var(--foreground))]',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };

interface LoginFormProps extends React.ComponentProps<'form'> {
  onToggleToRegister?: () => void;
}

export function LoginForm({
  className,
  onToggleToRegister,
  ...props
}: LoginFormProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await authService.login(email, password);
      const destination = authService.getRedirectByRol(data?.rol ?? authService.getRol());
      navigate(destination);
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error inesperado. Revisa tu conexión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={cn('flex flex-col gap-6', className)} onSubmit={handleSubmit} {...props}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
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
            Inicia sesión en tu cuenta para continuar
          </p>
        </div>

        <Button
          variant='outline'
          type='button'
          onClick={() => authService.oauthLogin('google')}
          className='w-full h-11 font-medium transition-transform duration-200 ease-out active:scale-[0.98]'
        >
          <svg
            xmlns='http://www.w3.org/2000/svg'
            viewBox='0 0 24 24'
            className='w-4 h-4 mr-2'
          >
            <path
              d='M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z'
              fill='currentColor'
            />
          </svg>
          Continuar con Google
        </Button>

        <div className='relative'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t border-border' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background px-2 text-muted-foreground font-medium'>o</span>
          </div>
        </div>

        <div 
          className={`transition-all duration-200 ease-out overflow-hidden ${
            error ? 'max-h-24 opacity-100 mb-2 scale-100' : 'max-h-0 opacity-0 mb-0 scale-[0.95]'
          }`}
        >
          {error && (
            <div className="rounded-sm bg-destructive/10 border border-destructive/20 p-4 flex items-start gap-3">
              <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive font-medium">{error}</p>
            </div>
          )}
        </div>

        <div className='grid gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='email' direction="left">Correo Electrónico</Label>
            <Input
              id='email'
              type='email'
              placeholder='operador@peaje.com'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className='space-y-2'>
            <div className='flex items-center justify-between'>
              <Label htmlFor='password' direction="left">Contraseña</Label>
              <a
                href='#'
                className='text-xs text-primary underline-offset-4 hover:underline transition-all'
              >
                ¿Olvidaste tu contraseña?
              </a>
            </div>
            <div className="relative">
              <Input
                id='password'
                type={showPassword ? 'text' : 'password'}
                placeholder='••••••••'
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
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
              Autenticando...
            </>
          ) : (
            'Ingresar al Sistema'
          )}
        </Button>

        <p className='text-sm text-muted-foreground text-center mt-4'>
          ¿No tienes cuenta?{' '}
          <button
            type='button'
            onClick={onToggleToRegister}
            className='font-semibold text-primary underline underline-offset-4'
          >
            Regístrate
          </button>
        </p>

      </motion.div>
    </form>
  );
}