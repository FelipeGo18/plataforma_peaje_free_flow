import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Pqr } from '@/lib/pqr';

export const statusConfig = {
  abierto: { label: 'Abierto', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20', icon: AlertCircle },
  en_proceso: { label: 'En Proceso', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20', icon: Clock },
  resuelto: { label: 'Resuelto', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', icon: CheckCircle2 },
  cerrado: { label: 'Cerrado', color: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20', icon: CheckCircle2 },
};

export const priorityConfig = {
  baja: { label: 'Baja', color: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400' },
  media: { label: 'Media', color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400' },
  alta: { label: 'Alta', color: 'bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400' },
  urgente: { label: 'Urgente', color: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' },
};

export function PqrStatusBadge({ status }: { status: Pqr['estado'] }) {
  const config = statusConfig[status];
  const Icon = config.icon;
  return (
    <Badge variant="outline" className={`${config.color} flex items-center gap-1.5`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

export function PqrPriorityBadge({ priority }: { priority: Pqr['prioridad'] }) {
  const config = priorityConfig[priority];
  return (
    <Badge variant="outline" className={config.color}>
      {config.label}
    </Badge>
  );
}
