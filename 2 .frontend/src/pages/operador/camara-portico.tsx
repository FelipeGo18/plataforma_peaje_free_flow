import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PorticoStage } from '@/components/portico/portico-stage';
import { LecturasPanel } from '@/components/portico/lecturas-panel';
import { usePorticoWhep, type EstadoVideo } from '@/hooks/usePorticoWhep';
import { usePorticoPanel } from '@/hooks/usePorticoPanel';
import {
  formatearZona,
  porticoEnv,
  variablesFaltantes,
  type Caja,
} from '@/lib/portico-panel';

const ANCHO_DEFECTO = 2880;
const ALTO_DEFECTO = 1616;

const ETIQUETA_VIDEO: Record<EstadoVideo, { texto: string; punto: string }> = {
  conectando: { texto: 'Conectando', punto: 'bg-warning' },
  en_vivo: { texto: 'En vivo', punto: 'bg-success' },
  sin_senal: { texto: 'Sin señal', punto: 'bg-error' },
};

function Estado({
  etiqueta,
  children,
  punto,
}: {
  etiqueta: string;
  children: React.ReactNode;
  punto?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 bg-card px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {etiqueta}
      </dt>
      <dd className="flex items-center gap-2 font-mono text-sm text-foreground">
        {punto && <span className={`inline-block size-2 ${punto}`} aria-hidden="true" />}
        {children}
      </dd>
    </div>
  );
}

export default function CamaraPortico() {
  const faltantes = variablesFaltantes();

  const [editando, setEditando] = useState(false);
  const [propuesta, setPropuesta] = useState<Caja | null>(null);

  // Al llegar el broadcast `zona` (de este u otro cliente) se sale del modo edición.
  const alRecibirZona = () => {
    setEditando(false);
    setPropuesta(null);
  };

  const { videoRef, estado: estadoVideo } = usePorticoWhep(porticoEnv.whepUrl);
  const panel = usePorticoPanel({
    url: porticoEnv.panelUrl,
    token: porticoEnv.panelToken,
    onZona: alRecibirZona,
  });

  const { conectado, config, zona, fps, snaps, cuadroRef, enviarZona } = panel;
  const video = ETIQUETA_VIDEO[estadoVideo];

  const cancelar = () => {
    setEditando(false);
    setPropuesta(null);
  };

  const guardar = () => {
    if (propuesta) enviarZona(propuesta);
  };

  return (
    <div className="p-4 md:p-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Cámara del pórtico</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Calibración del detector de placas: video en vivo, zona de captura y últimas lecturas.
        </p>
      </header>

      {faltantes.length > 0 && (
        <Alert variant="warning" className="mb-6">
          <div>
            <AlertTitle>Falta configurar la conexión con la Jetson</AlertTitle>
            <AlertDescription>
              Define en <span className="font-mono">.env.local</span> y reinicia{' '}
              <span className="font-mono">pnpm dev</span>:{' '}
              {faltantes.map((nombre, i) => (
                <span key={nombre}>
                  {i > 0 && ', '}
                  <span className="font-mono font-bold">{nombre}</span>
                </span>
              ))}
              . Ejemplos en <span className="font-mono">.env.example</span>.
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Barra de estado */}
      <dl className="mb-4 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 xl:grid-cols-6">
        <Estado etiqueta="Video" punto={porticoEnv.whepUrl ? video.punto : 'bg-error'}>
          {porticoEnv.whepUrl ? video.texto : 'No configurado'}
        </Estado>
        <Estado
          etiqueta="Panel del detector"
          punto={conectado ? 'bg-success' : 'bg-error'}
        >
          {!porticoEnv.panelUrl ? 'No configurado' : conectado ? 'Conectado' : 'Desconectado'}
        </Estado>
        <Estado etiqueta="FPS del detector">{fps !== null ? fps.toFixed(1) : '—'}</Estado>
        <Estado etiqueta="Disparo">{config?.disparo ?? '—'}</Estado>
        <Estado etiqueta="Sentido">{config?.sentido ?? '—'}</Estado>
        <Estado etiqueta="Zona actual">{zona ? formatearZona(zona) : '—'}</Estado>
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <PorticoStage
            videoRef={videoRef}
            estadoVideo={porticoEnv.whepUrl ? estadoVideo : 'sin_senal'}
            ancho={config?.ancho ?? ANCHO_DEFECTO}
            alto={config?.alto ?? ALTO_DEFECTO}
            zona={zona}
            cuadroRef={cuadroRef}
            editando={editando}
            propuesta={propuesta}
            onPropuesta={setPropuesta}
            onPropuestaPequena={() =>
              toast.error('La zona es muy pequeña: mínimo 3 % por cada lado')
            }
            // Que el video y el botón "Editar zona" quepan en la pantalla sin hacer scroll
            className="max-h-[calc(100vh-18rem)]"
          />

          <div className="mt-3 flex flex-wrap items-center gap-3 border border-border bg-card p-3">
            {editando ? (
              <>
                <Button
                  className="rounded-sm shadow-none"
                  onClick={guardar}
                  disabled={!propuesta || !conectado}
                >
                  Guardar
                </Button>
                <Button variant="outline" className="rounded-sm shadow-none" onClick={cancelar}>
                  Cancelar
                </Button>
                <p className="text-sm text-muted-foreground">
                  {propuesta ? (
                    <>
                      Zona propuesta:{' '}
                      <span className="font-mono text-foreground">{formatearZona(propuesta)}</span>
                    </>
                  ) : (
                    'Arrastra sobre el video para dibujar la nueva zona (mínimo 3 % por lado).'
                  )}
                </p>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="rounded-sm shadow-none"
                  onClick={() => setEditando(true)}
                  disabled={!conectado}
                >
                  Editar zona
                </Button>
                <p className="text-sm text-muted-foreground">
                  {conectado
                    ? 'La zona define dónde el detector captura placas.'
                    : 'Conecta el panel del detector para editar la zona.'}
                </p>
              </>
            )}
          </div>
        </div>

        <LecturasPanel
          snaps={snaps}
          className="min-w-0 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto"
        />
      </div>
    </div>
  );
}
