import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { authService } from '@/lib/auth';
import { LiveVideoPlayerHLS } from '@/components/LiveVideoPlayerHLS';

// Import placeholders or existing components for other sections
// For now we will use placeholder blocks to show the structure
import { Activity, AlertTriangle, Search, Cpu, Users, Car, DollarSign, Settings, Plug, FileText } from 'lucide-react';

export function CommandHub() {
  const rol = authService.getRol();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      
      {/* ── HERO SECTION: VIDEO (Solo Staff) ── */}
      {(rol === 'sysadmin' || rol === 'operador') && (
        <section className="relative w-full h-[50vh] min-h-[400px] border-b border-border bg-black overflow-hidden" id="monitoreo-vivo">
          <div className="absolute inset-0 opacity-70">
             <LiveVideoPlayerHLS streamId="stream" />
          </div>
          
          {/* HUD Overlay */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-red-500 text-xs font-bold tracking-[0.2em] uppercase">Rec LIVE</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter drop-shadow-md">
                  CENTRO DE MANDO
                </h1>
                <p className="text-white/70 font-mono text-sm mt-2">
                  ZONA NORTE · PEAJE FREE FLOW
                </p>
              </div>
              
              {/* Quick HUD Metrics */}
              <div className="hidden md:flex gap-4">
                <div className="bg-black/40 backdrop-blur-md border border-white/10 p-4 rounded-lg">
                  <p className="text-white/50 text-[10px] uppercase tracking-widest mb-1">FPS</p>
                  <p className="text-white font-mono text-xl">29.9</p>
                </div>
                <div className="bg-black/40 backdrop-blur-md border border-white/10 p-4 rounded-lg">
                  <p className="text-white/50 text-[10px] uppercase tracking-widest mb-1">Estado IA</p>
                  <p className="text-green-400 font-mono text-xl">ACTIVA</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <span className="bg-white text-black px-2 py-1 text-[10px] font-bold uppercase">Op: {rol}</span>
              <span className="bg-black/50 text-white border border-white/20 px-2 py-1 text-[10px] font-mono">
                {new Date().toLocaleTimeString()}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ── HERO SECTION: CLIENTE ── */}
      {rol === 'cliente' && (
        <section className="relative w-full py-24 px-8 border-b border-border bg-card">
          <div className="max-w-[1920px] mx-auto">
             <p className="text-xs uppercase tracking-[0.3em] text-primary mb-2">Bienvenido de vuelta</p>
             <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-foreground">
               Mi Panel
             </h1>
          </div>
        </section>
      )}

      {/* ── BANDS CONTAINER ── */}
      <div className="max-w-[1920px] mx-auto w-full p-4 md:p-8 flex flex-col gap-6 md:gap-8">
        
        {/* Sysadmin Specific Bands */}
        {rol === 'sysadmin' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
             <PlaceholderBand id="usuarios-staff" icon={Users} title="Usuarios Staff" value="12 Activos" link={`/${rol}/usuarios-staff`} />
             <PlaceholderBand id="parametros" icon={Settings} title="Parámetros" value="Config Global" link={`/${rol}/parametros`} />
             <PlaceholderBand id="integraciones" icon={Plug} title="Integraciones" value="3/3 Conectadas" link={`/${rol}/integraciones`} />
             <PlaceholderBand id="auditoria" icon={FileText} title="Auditoría" value="Logs Recientes" link={`/${rol}/auditoria`} />
          </div>
        )}

        {/* Staff Shared Bands */}
        {(rol === 'sysadmin' || rol === 'operador') && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <PlaceholderBand id="transacciones" icon={Search} title="Transacciones" value="2,304 Hoy" link={`/${rol}/transacciones`} />
             <PlaceholderBand id="infracciones" icon={AlertTriangle} title="Infracciones" value="15 Pendientes" link={`/${rol}/infracciones`} />
             <PlaceholderBand id="tarifas" icon={DollarSign} title="Tarifas" value="14 Vigentes" link={`/${rol}/tarifas`} />
          </div>
        )}

        {/* Cliente Shared Bands */}
        {rol === 'cliente' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <PlaceholderBand id="vehiculos" icon={Car} title="Mis Vehículos" value="2 Registrados" link="/cliente/vehiculos" />
             <PlaceholderBand id="pagos-pendientes" icon={DollarSign} title="Saldos" value="$0 COP" link="/cliente/pagos-pendientes" />
          </div>
        )}

      </div>

    </div>
  );
}

// A helper component to render empty bands for now
function PlaceholderBand({ id, icon: Icon, title, value, link }: { id: string, icon: any, title: string, value: string, link?: string }) {
  const navigate = useNavigate();

  return (
    <div 
      id={id} 
      onClick={() => link && navigate(link)}
      className="p-6 flex items-center gap-4 bg-card border border-border/50 shadow-sm rounded-xl transition-all hover:bg-muted/30 hover:border-border hover:shadow-md group cursor-pointer"
    >
      <div className="p-4 rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0">
        <Icon className="size-6" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-xs text-muted-foreground font-bold tracking-wider uppercase mb-1 truncate">{title}</h3>
        <p className="text-xl md:text-2xl font-black tracking-tight text-foreground truncate">
          {value}
        </p>
      </div>
      <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2 text-primary">
        →
      </div>
    </div>
  )
}
