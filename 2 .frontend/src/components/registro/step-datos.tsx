import { useState } from 'react';
import type { RegistroData } from '@/pages/registro';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { User, Building2, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  data: RegistroData;
  update: (d: Partial<RegistroData>) => void;
  onNext: () => void;
}

export function StepDatos({ data, update, onNext }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!data.nombre.trim()) e.nombre = 'El nombre es obligatorio';
    if (!data.documento.trim()) e.documento = 'El documento es obligatorio';
    if (!data.email.trim() || !/\S+@\S+\.\S+/.test(data.email)) e.email = 'Ingresa un email válido';
    if (!data.telefono.trim() || data.telefono.length < 7) e.telefono = 'Ingresa un teléfono válido';
    if (!data.password || data.password.length < 6) e.password = 'Mínimo 6 caracteres';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (validate()) onNext();
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Datos Personales</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Ingresa tus datos para crear tu cuenta Free-Flow
        </p>
      </div>

      {/* Tipo persona */}
      <div className="flex gap-2">
        {[
          { val: 'natural' as const, label: 'Persona Natural', icon: User },
          { val: 'empresa' as const, label: 'Empresa', icon: Building2 },
        ].map(({ val, label, icon: Icon }) => (
          <button
            key={val}
            onClick={() => update({ tipoPersona: val })}
            className={cn(
              'flex-1 flex items-center gap-2 border p-3 text-sm font-medium transition-all duration-150 active:scale-[0.98]',
              data.tipoPersona === val
                ? 'border-primary bg-primary/5 text-foreground'
                : 'border-border text-muted-foreground hover:border-muted-foreground/50',
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="nombre" direction="left">
            {data.tipoPersona === 'empresa' ? 'Razón Social' : 'Nombre Completo'}
          </Label>
          <Input
            id="nombre"
            placeholder={data.tipoPersona === 'empresa' ? 'Transportes XYZ S.A.S.' : 'Felipe González'}
            value={data.nombre}
            onChange={(e) => update({ nombre: e.target.value })}
            aria-invalid={!!errors.nombre}
          />
          {errors.nombre && <p className="text-xs text-error">{errors.nombre}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="documento" direction="left">
            {data.tipoPersona === 'empresa' ? 'NIT' : 'Cédula de Ciudadanía'}
          </Label>
          <Input
            id="documento"
            placeholder={data.tipoPersona === 'empresa' ? '900.123.456-7' : '1.234.567.890'}
            value={data.documento}
            onChange={(e) => update({ documento: e.target.value })}
            aria-invalid={!!errors.documento}
          />
          {errors.documento && <p className="text-xs text-error">{errors.documento}</p>}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" direction="left">Correo Electrónico</Label>
            <Input
              id="email"
              type="email"
              placeholder="correo@ejemplo.com"
              value={data.email}
              onChange={(e) => update({ email: e.target.value })}
              aria-invalid={!!errors.email}
            />
            {errors.email && <p className="text-xs text-error">{errors.email}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telefono" direction="left">Teléfono</Label>
            <Input
              id="telefono"
              type="tel"
              placeholder="300 123 4567"
              value={data.telefono}
              onChange={(e) => update({ telefono: e.target.value })}
              aria-invalid={!!errors.telefono}
            />
            {errors.telefono && <p className="text-xs text-error">{errors.telefono}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" direction="left">Contraseña</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Mínimo 6 caracteres"
              value={data.password}
              onChange={(e) => update({ password: e.target.value })}
              aria-invalid={!!errors.password}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-error">{errors.password}</p>}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleNext} className="px-8 h-11 text-xs font-bold uppercase tracking-wider transition-all hover:translate-y-[-1px]">
          Continuar
          <ArrowRight className="size-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
}
