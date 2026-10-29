import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@/lib/utils';
import {
  cajaDesdePuntos,
  zonaCumpleMinimo,
  type Caja,
  type EstadoCaja,
} from '@/lib/portico-panel';
import type { CuadroRecibido } from '@/hooks/usePorticoPanel';
import type { EstadoVideo } from '@/hooks/usePorticoWhep';

/** Si pasa más de este tiempo sin `cuadro`, se borran los recuadros. */
const CUADRO_VIGENCIA_MS = 1000;

// Colores de los recuadros por estado: son los mismos que dibuja el detector en
// la Jetson, para que operador y técnico hablen del mismo color. La zona usa --error.
const COLOR_CAJA: Record<EstadoCaja, string> = {
  fuera: 'gold',
  dentro: 'dodgerblue',
  disparada: 'limegreen',
};

interface Rectangulo {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface DatosDibujo {
  zona: Caja | null;
  propuesta: Caja | null;
  arrastre: Caja | null;
  editando: boolean;
  cuadro: CuadroRecibido | null;
}

function leerColor(nombre: string, respaldo: string): string {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  return valor || respaldo;
}

function etiqueta(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  fondo: string,
  tinta: string,
  alto: number,
) {
  ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
  const ancho = ctx.measureText(texto).width + 10;
  // Si no cabe arriba del punto, va adentro.
  const yTop = y - alto >= 0 ? y - alto : y;
  ctx.fillStyle = fondo;
  ctx.fillRect(x, yTop, ancho, alto);
  ctx.fillStyle = tinta;
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, x + 5, yTop + alto / 2);
}

function dibujar(ctx: CanvasRenderingContext2D, w: number, h: number, datos: DatosDibujo) {
  ctx.clearRect(0, 0, w, h);

  const colorZona = leerColor('--error', 'red');
  const colorEdicion = leerColor('--primary', 'orange');

  // Mientras se edita, la zona vigente es la propuesta (o el arrastre en curso).
  const nueva = datos.editando ? (datos.arrastre ?? datos.propuesta) : null;
  const zonaDibujada = nueva ?? datos.zona;
  const color = nueva ? colorEdicion : colorZona;

  if (zonaDibujada) {
    const [x1, y1, x2, y2] = zonaDibujada;
    const rx = x1 * w;
    const ry = y1 * h;
    const rw = (x2 - x1) * w;
    const rh = (y2 - y1) * h;

    // Fuera de la zona, oscurecido (~55 %).
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(rx, ry, rw, rh);
    ctx.fill('evenodd');

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(nueva ? [8, 5] : []);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);

    etiqueta(ctx, nueva ? 'NUEVA ZONA' : 'ZONA DE CAPTURA', rx, ry, color, 'white', 18);
  }

  // Zona vigente con línea tenue mientras se propone otra.
  if (nueva && datos.zona) {
    const [x1, y1, x2, y2] = datos.zona;
    ctx.strokeStyle = colorZona;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeRect(x1 * w, y1 * h, (x2 - x1) * w, (y2 - y1) * h);
    ctx.setLineDash([]);
  }

  if (datos.cuadro) {
    for (const { id, caja, estado } of datos.cuadro.mensaje.cajas) {
      const [x1, y1, x2, y2] = caja;
      const colorCaja = COLOR_CAJA[estado] ?? COLOR_CAJA.fuera;
      ctx.strokeStyle = colorCaja;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1 * w, y1 * h, (x2 - x1) * w, (y2 - y1) * h);
      etiqueta(ctx, `#${id}`, x1 * w, y1 * h, colorCaja, 'black', 16);
    }
  }
}

interface PorticoStageProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  estadoVideo: EstadoVideo;
  /** Dimensiones de respaldo mientras el video no reporta las suyas. */
  ancho: number;
  alto: number;
  zona: Caja | null;
  cuadroRef: RefObject<CuadroRecibido | null>;
  editando: boolean;
  propuesta: Caja | null;
  onPropuesta: (caja: Caja) => void;
  /** Se llama si el rectángulo dibujado es menor al mínimo y se descartó. */
  onPropuestaPequena?: () => void;
  className?: string;
}

/**
 * Video con un `<canvas>` encima, alineado con el área visible del video
 * (object-fit: contain). El canvas ocupa exactamente el rectángulo del
 * contenido, así las fracciones 0–1 del contrato se dibujan sin conversiones.
 */
export function PorticoStage({
  videoRef,
  estadoVideo,
  ancho,
  alto,
  zona,
  cuadroRef,
  editando,
  propuesta,
  onPropuesta,
  onPropuestaPequena,
  className,
}: PorticoStageProps) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rect, setRect] = useState<Rectangulo>({ left: 0, top: 0, width: 0, height: 0 });

  // Estado leído por el bucle de dibujo sin re-crearlo.
  const datosRef = useRef({ zona, propuesta, editando });
  useEffect(() => {
    datosRef.current = { zona, propuesta, editando };
  });
  const arrastreRef = useRef<{ inicio: [number, number]; actual: [number, number] } | null>(null);
  const versionRef = useRef(0);

  const calcularRect = useCallback(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return;
    const W = contenedor.clientWidth;
    const H = contenedor.clientHeight;
    const vw = videoRef.current?.videoWidth || ancho;
    const vh = videoRef.current?.videoHeight || alto;
    if (!W || !H || !vw || !vh) return;
    const escala = Math.min(W / vw, H / vh);
    const width = vw * escala;
    const height = vh * escala;
    const nuevo = { left: (W - width) / 2, top: (H - height) / 2, width, height };
    setRect((previo) =>
      Math.abs(previo.left - nuevo.left) < 0.5 &&
      Math.abs(previo.top - nuevo.top) < 0.5 &&
      Math.abs(previo.width - nuevo.width) < 0.5 &&
      Math.abs(previo.height - nuevo.height) < 0.5
        ? previo
        : nuevo,
    );
  }, [videoRef, ancho, alto]);

  useEffect(() => {
    const contenedor = contenedorRef.current;
    const video = videoRef.current;
    if (!contenedor) return;
    const observador = new ResizeObserver(calcularRect);
    observador.observe(contenedor);
    video?.addEventListener('loadedmetadata', calcularRect);
    video?.addEventListener('resize', calcularRect);
    return () => {
      observador.disconnect();
      video?.removeEventListener('loadedmetadata', calcularRect);
      video?.removeEventListener('resize', calcularRect);
    };
  }, [calcularRect, videoRef]);

  // Bucle de dibujo: solo repinta cuando algo cambió.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let ultimo: {
      cuadro: CuadroRecibido | null;
      zona: Caja | null;
      propuesta: Caja | null;
      editando: boolean;
      version: number;
    } | null = null;

    const bucle = () => {
      raf = requestAnimationFrame(bucle);
      const { zona: z, propuesta: p, editando: e } = datosRef.current;
      const recibido = cuadroRef.current;
      const cuadro =
        recibido && performance.now() - recibido.recibidoEn <= CUADRO_VIGENCIA_MS ? recibido : null;
      const version = versionRef.current;

      if (
        ultimo &&
        ultimo.cuadro === cuadro &&
        ultimo.zona === z &&
        ultimo.propuesta === p &&
        ultimo.editando === e &&
        ultimo.version === version
      ) {
        return;
      }
      ultimo = { cuadro, zona: z, propuesta: p, editando: e, version };

      const arrastre = arrastreRef.current
        ? cajaDesdePuntos(arrastreRef.current.inicio, arrastreRef.current.actual)
        : null;
      dibujar(ctx, rect.width, rect.height, {
        zona: z,
        propuesta: p,
        arrastre,
        editando: e,
        cuadro,
      });
    };
    raf = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(raf);
  }, [rect, cuadroRef]);

  const aFraccion = (evento: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const caja = evento.currentTarget.getBoundingClientRect();
    return [
      (evento.clientX - caja.left) / caja.width,
      (evento.clientY - caja.top) / caja.height,
    ];
  };

  const alPresionar = (evento: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editando || evento.button !== 0) return;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    const punto = aFraccion(evento);
    arrastreRef.current = { inicio: punto, actual: punto };
    versionRef.current++;
  };

  const alMover = (evento: React.PointerEvent<HTMLCanvasElement>) => {
    if (!arrastreRef.current) return;
    arrastreRef.current.actual = aFraccion(evento);
    versionRef.current++;
  };

  const alSoltar = (evento: React.PointerEvent<HTMLCanvasElement>) => {
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    arrastreRef.current = null;
    versionRef.current++;
    const caja = cajaDesdePuntos(arrastre.inicio, aFraccion(evento));
    if (zonaCumpleMinimo(caja)) {
      // Se adelanta al render para que no parpadee la propuesta anterior.
      datosRef.current = { ...datosRef.current, propuesta: caja };
      onPropuesta(caja);
    } else {
      onPropuestaPequena?.();
    }
  };

  const alCancelar = () => {
    arrastreRef.current = null;
    versionRef.current++;
  };

  return (
    <div
      ref={contenedorRef}
      className={cn('relative w-full overflow-hidden border border-border bg-black', className)}
      style={{ aspectRatio: `${ancho} / ${alto}` }}
    >
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute inset-0 h-full w-full object-contain"
      />
      <canvas
        ref={canvasRef}
        className={cn(
          'absolute touch-none',
          editando ? 'cursor-crosshair' : 'pointer-events-none',
        )}
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alCancelar}
      />
      {estadoVideo !== 'en_vivo' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60">
          <span className="border border-border bg-card px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            {estadoVideo === 'conectando' ? 'Conectando video…' : 'Sin señal de video'}
          </span>
        </div>
      )}
    </div>
  );
}
