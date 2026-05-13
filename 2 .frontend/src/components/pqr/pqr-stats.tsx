import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Pqr } from '@/lib/pqr';

interface PqrStatsProps {
  pqrs: Pqr[];
}

export function PqrStats({ pqrs }: PqrStatsProps) {
  const enProceso = pqrs.filter(p => p.estado === 'en_proceso' || p.estado === 'abierto').length;
  const resueltas = pqrs.filter(p => p.estado === 'resuelto').length;

  const stats = [
    { label: 'Total Radicadas', value: pqrs.length },
    { label: 'En Proceso', value: enProceso, color: 'text-amber-500' },
    { label: 'Resueltas', value: resueltas, color: 'text-emerald-500' },
    { label: 'Tiempo Promedio', value: '48h' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <Card key={i} className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium uppercase tracking-wider">{stat.label}</CardDescription>
            <CardTitle className="text-3xl font-bold">{stat.value}</CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
