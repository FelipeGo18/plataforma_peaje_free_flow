import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Car, CreditCard, History, Wallet, ArrowRight, Gauge } from 'lucide-react';
import { authService } from '@/lib/auth';

export function DashboardCliente() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState('');

  useEffect(() => {
    const cargarPerfil = async () => {
      try {
        const perfil = await authService.getProfile();
        setNombre(perfil.nombre || perfil.email.split('@')[0]);
      } catch {
        setNombre(localStorage.getItem('user_email')?.split('@')[0] ?? 'Usuario');
      }
    };

    cargarPerfil();
  }, []);

  const actions = [
    {
      title: 'Vehículos',
      description: 'Gestiona las placas asociadas a tu cuenta.',
      path: '/cliente/vehiculos',
      icon: Car,
      meta: 'CRUD PLACAS',
    },
    {
      title: 'Pagos pendientes',
      description: 'Consulta tránsitos por pagar dentro de la ventana operativa.',
      path: '/cliente/pagos-pendientes',
      icon: CreditCard,
      meta: 'RF-020',
    },
    {
      title: 'Métodos de pago',
      description: 'Administra tarjetas, PSE o saldo prepago.',
      path: '/cliente/metodos-pago',
      icon: Wallet,
      meta: 'COBRO',
    },
    {
      title: 'Historial',
      description: 'Revisa tus tránsitos y comprobantes electrónicos.',
      path: '/cliente/historial',
      icon: History,
      meta: '24 MESES',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
              <Gauge className="size-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Portal Cliente</p>
              <h1 className="text-2xl font-bold tracking-tight">Bienvenido, {nombre || 'Usuario'}</h1>
            </div>
          </div>
          <span className="hidden md:inline-flex border border-border px-3 py-1 text-xs font-mono text-muted-foreground">
            DATOS REALES
          </span>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-muted-foreground max-w-3xl">
            Selecciona el módulo que necesitas gestionar. Los indicadores operativos se conectarán directamente con los servicios reales del backend.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {actions.map((action) => (
          <button
            key={action.path}
            onClick={() => navigate(action.path)}
            className="group bg-card border border-border text-left hover:border-primary transition-colors"
          >
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <action.icon className="size-5 text-primary" />
              <span className="font-mono text-[11px] text-muted-foreground">{action.meta}</span>
            </div>
            <div className="p-4 min-h-32 flex flex-col">
              <h2 className="font-bold text-foreground">{action.title}</h2>
              <p className="text-sm text-muted-foreground mt-2 flex-1">{action.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                Abrir módulo <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
