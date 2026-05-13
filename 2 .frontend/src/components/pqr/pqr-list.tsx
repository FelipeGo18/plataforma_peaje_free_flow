import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronRight, MessageSquare } from 'lucide-react';
import type { Pqr } from '@/lib/pqr';
import { PqrPriorityBadge, statusConfig } from './pqr-badges';

interface PqrListProps {
  pqrs: Pqr[];
  onSelect: (pqr: Pqr) => void;
  loading: boolean;
}

export function PqrList({ pqrs, onSelect, loading }: PqrListProps) {
  if (loading) {
    return (
      <div className="p-20 flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        <p className="text-zinc-500">Cargando tus solicitudes...</p>
      </div>
    );
  }

  if (pqrs.length === 0) {
    return (
      <div className="p-20 flex flex-col items-center justify-center text-center space-y-4">
        <div className="bg-zinc-100 dark:bg-zinc-800 p-6 rounded-full">
          <MessageSquare className="h-10 w-10 text-zinc-400" />
        </div>
        <div>
          <h3 className="text-xl font-bold">No tienes solicitudes activas</h3>
          <p className="text-zinc-500 max-w-xs mx-auto">
            Si tienes algún problema o sugerencia, crea una nueva PQR haciendo clic en el botón superior.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {pqrs.map((pqr) => {
          const config = statusConfig[pqr.estado];
          const StatusIcon = config.icon;
          return (
            <div 
              key={pqr.id}
              onClick={() => onSelect(pqr)}
              className="flex items-center justify-between p-6 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer group"
            >
              <div className="flex items-start gap-4">
                <div className={`mt-1 p-2 rounded-lg ${config.color}`}>
                  <StatusIcon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                      {pqr.radicado}
                    </span>
                    <PqrPriorityBadge priority={pqr.prioridad} />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-900 dark:text-white group-hover:text-primary transition-colors">
                    {pqr.asunto}
                  </h3>
                  <p className="text-sm text-zinc-500 line-clamp-1 max-w-md">
                    {pqr.pqr_categorias?.nombre} • {pqr.peajes?.nombre} • {format(new Date(pqr.creado_en), "d 'de' MMMM, yyyy", { locale: es })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium">{config.label}</p>
                  <p className="text-xs text-zinc-500">
                    Actualizado {format(new Date(pqr.actualizado_en), 'HH:mm')}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-zinc-300 group-hover:text-primary transition-all group-hover:translate-x-1" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
