import { memo, useState } from 'react';
import { VehiclePlateBadge } from '@/components/ui/vehicle-plate';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { PanelSnap } from '@/lib/portico-panel';

const formatearHora = (iso: string): string =>
  new Date(iso).toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {etiqueta}
      </dt>
      <dd className="font-mono text-sm text-foreground">{valor}</dd>
    </div>
  );
}

function TarjetaLectura({ snap, onAmpliar }: { snap: PanelSnap; onAmpliar: () => void }) {
  return (
    <article className="border border-border bg-card">
      <header className="flex items-center border-b border-border px-3 py-2">
        {snap.placa ? (
          <VehiclePlateBadge plate={snap.placa} size="lg" />
        ) : (
          <span className="border border-warning px-2 py-1 text-sm font-bold text-warning">
            Sin lectura · revisión manual
          </span>
        )}
      </header>

      <div className="grid grid-cols-[1fr_auto] gap-3 p-3">
        <dl className="grid grid-cols-2 content-start gap-x-3 gap-y-2">
          <Dato etiqueta="Confianza" valor={`${Math.round(snap.confianza * 100)} %`} />
          <Dato etiqueta="Votos" valor={String(snap.votos)} />
          <div className="col-span-2">
            <Dato etiqueta="Hora" valor={formatearHora(snap.hora)} />
          </div>
        </dl>
        <button
          type="button"
          onClick={onAmpliar}
          title="Ampliar foto"
          className="block w-28 overflow-hidden border border-border transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <img src={snap.foto} alt="Foto de la lectura" className="block w-full" />
        </button>
      </div>

      {snap.recortes.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-t border-border p-3">
          {snap.recortes.map((recorte, indice) => (
            <figure key={indice} className="flex shrink-0 flex-col items-start gap-1">
              <img
                src={recorte.imagen}
                alt={`Recorte de placa ${recorte.texto}`}
                className="block h-12 w-auto border border-border"
              />
              <figcaption className="font-mono text-xs text-foreground">
                {recorte.texto || '—'}
              </figcaption>
              <span className="font-mono text-[10px] text-muted-foreground">
                {recorte.ancho} px
              </span>
            </figure>
          ))}
        </div>
      )}
    </article>
  );
}

interface LecturasPanelProps {
  snaps: PanelSnap[];
  className?: string;
}

/** Lista de lecturas de placa del detector (la más reciente arriba). */
export const LecturasPanel = memo(function LecturasPanel({ snaps, className }: LecturasPanelProps) {
  const [ampliada, setAmpliada] = useState<PanelSnap | null>(null);

  return (
    <section className={className}>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
          Lecturas recientes
        </h2>
        <span className="font-mono text-xs text-muted-foreground">{snaps.length}/20</span>
      </div>

      {snaps.length === 0 ? (
        <div className="border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Aún no hay lecturas. Aparecerán aquí cuando el detector lea una placa.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {snaps.map((snap) => (
            <TarjetaLectura key={snap.id} snap={snap} onAmpliar={() => setAmpliada(snap)} />
          ))}
        </div>
      )}

      <Dialog open={ampliada !== null} onOpenChange={(abierto) => !abierto && setAmpliada(null)}>
        <DialogContent className="rounded-sm shadow-none sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-mono">
              {ampliada?.placa ?? 'Sin lectura · revisión manual'}
            </DialogTitle>
          </DialogHeader>
          {ampliada && (
            <img
              src={ampliada.foto}
              alt="Foto completa de la lectura"
              className="max-h-[75vh] w-full border border-border object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
});
