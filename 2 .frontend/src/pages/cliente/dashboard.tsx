import { useNavigate } from 'react-router';
import { StatCard } from '@/components/ui/stat-card';
import { AlertBanner } from '@/components/ui/alert-banner';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Wallet, Car, BarChart3, AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

// Simulated data
const MOCK_TRANSITOS = [
  { id: 1, fecha: '27 Abr 2026 — 08:32', peaje: 'Peaje Chusacá', placa: 'ABC123', monto: '$12.400', estado: 'pagado' },
  { id: 2, fecha: '25 Abr 2026 — 14:10', peaje: 'Peaje Mondoñedo', placa: 'ABC123', monto: '$9.800', estado: 'pagado' },
  { id: 3, fecha: '22 Abr 2026 — 10:55', peaje: 'Peaje Los Patios', placa: 'XYZ789', monto: '$15.200', estado: 'pagado' },
  { id: 4, fecha: '20 Abr 2026 — 07:20', peaje: 'Peaje Chusacá', placa: 'ABC123', monto: '$12.400', estado: 'pendiente' },
  { id: 5, fecha: '18 Abr 2026 — 16:45', peaje: 'Peaje Siberia', placa: 'ABC123', monto: '$11.600', estado: 'pagado' },
];

export function DashboardCliente() {
  const navigate = useNavigate();
  const pendientes = MOCK_TRANSITOS.filter((t) => t.estado === 'pendiente').length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bienvenido, Felipe</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Aquí tienes el resumen de tu cuenta Free-Flow
        </p>
      </div>

      {/* Alert for pending payments */}
      {pendientes > 0 && (
        <AlertBanner
          variant="danger"
          icon={AlertTriangle}
          title={`Tienes ${pendientes} pago${pendientes > 1 ? 's' : ''} pendiente${pendientes > 1 ? 's' : ''}`}
          description="Paga antes de que se cumpla el plazo de 72 horas para evitar una infracción en el SIMIT."
          action={{
            label: 'Pagar Ahora',
            onClick: () => navigate('/cliente/pagos-pendientes'),
          }}
        />
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Saldo Prepago" value="$45.600" icon={Wallet} variant="success" trend={{ value: '+$20.000', positive: true }} />
        <StatCard label="Vehículos" value="2" icon={Car} />
        <StatCard label="Tránsitos (Mes)" value="12" icon={BarChart3} trend={{ value: '+3', positive: true }} />
        <StatCard label="Pendientes" value={pendientes} icon={AlertTriangle} variant={pendientes > 0 ? 'danger' : 'default'} />
      </div>

      {/* Last transits table */}
      <div className="border border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-bold uppercase tracking-wider">Últimos Tránsitos</h3>
          <button
            onClick={() => navigate('/cliente/historial')}
            className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline underline-offset-2"
          >
            Ver todo <ArrowRight className="size-3" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                <th className="px-4 py-2.5 text-left font-semibold">Fecha</th>
                <th className="px-4 py-2.5 text-left font-semibold">Peaje</th>
                <th className="px-4 py-2.5 text-left font-semibold">Placa</th>
                <th className="px-4 py-2.5 text-right font-semibold">Monto</th>
                <th className="px-4 py-2.5 text-right font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_TRANSITOS.map((t, i) => (
                <motion.tr
                  key={t.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.2 }}
                  className="border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors duration-100"
                >
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    <Clock className="size-3 inline mr-1.5 -mt-0.5" />{t.fecha}
                  </td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{t.peaje}</td>
                  <td className="px-4 py-3"><VehiclePlateBadge plate={t.placa} size="sm" /></td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{t.monto}</td>
                  <td className="px-4 py-3 text-right">
                    <Badge variant={t.estado === 'pagado' ? 'secondary' : 'destructive'} className="text-xs">
                      {t.estado === 'pagado' ? '✓ Pagado' : '⚠ Pendiente'}
                    </Badge>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
