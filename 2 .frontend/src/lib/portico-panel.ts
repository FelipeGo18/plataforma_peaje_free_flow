// Contrato del WebSocket del panel del detector (Jetson) y utilidades de la
// vista "Cámara del pórtico". Todas las coordenadas son fracciones 0–1 de la
// imagen completa: [x1, y1, x2, y2].

export type Caja = [number, number, number, number];

export type EstadoCaja = 'fuera' | 'dentro' | 'disparada';

export interface CajaDetectada {
  id: number;
  caja: Caja;
  estado: EstadoCaja;
}

export interface PanelRecorte {
  /** data URL JPEG del recorte de la placa. */
  imagen: string;
  /** Texto leído por el OCR sobre este recorte. */
  texto: string;
  /** Ancho en px del recorte original. */
  ancho: number;
}

export interface PanelSnap {
  tipo: 'snap';
  id: string;
  hora: string;
  /** `null` = sin consenso, va a revisión manual. */
  placa: string | null;
  /** Fracción 0–1. */
  confianza: number;
  votos: number;
  /** data URL JPEG de la foto completa reducida a 960 px con el recuadro dibujado. */
  foto: string;
  recortes: PanelRecorte[];
}

export interface PanelHola {
  tipo: 'hola';
  portico: string;
  disparo: string;
  sentido: string;
  zona: Caja;
  ancho: number;
  alto: number;
  /** Del más reciente al más viejo (hasta 20). */
  snaps: PanelSnap[];
}

export interface PanelCuadro {
  tipo: 'cuadro';
  hora: string;
  fps: number;
  cajas: CajaDetectada[];
}

export interface PanelZona {
  tipo: 'zona';
  zona: Caja;
}

export interface PanelError {
  tipo: 'error';
  mensaje: string;
}

export type MensajeServidor = PanelHola | PanelCuadro | PanelZona | PanelSnap | PanelError;

export interface MensajeZonaCliente {
  tipo: 'zona';
  zona: Caja;
  token?: string;
}

const TIPOS_SERVIDOR: ReadonlyArray<MensajeServidor['tipo']> = ['hola', 'cuadro', 'zona', 'snap', 'error'];

/** Parsea un mensaje del servidor; devuelve `null` si no es JSON o no trae un `tipo` conocido. */
export function parsearMensaje(texto: string): MensajeServidor | null {
  try {
    const dato: unknown = JSON.parse(texto);
    if (typeof dato !== 'object' || dato === null || !('tipo' in dato)) return null;
    const tipo = (dato as { tipo: unknown }).tipo;
    if (!TIPOS_SERVIDOR.includes(tipo as MensajeServidor['tipo'])) return null;
    return dato as MensajeServidor;
  } catch {
    return null;
  }
}

// ── Configuración por variables de entorno ──────────────────────────────────

function leerVariable(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : undefined;
}

export const porticoEnv = {
  whepUrl: leerVariable(import.meta.env.VITE_PORTICO_WHEP_URL),
  panelUrl: leerVariable(import.meta.env.VITE_PORTICO_PANEL_URL),
  panelToken: leerVariable(import.meta.env.VITE_PORTICO_PANEL_TOKEN),
};

/** Variables obligatorias que no están definidas (el token es opcional). */
export function variablesFaltantes(): string[] {
  const faltan: string[] = [];
  if (!porticoEnv.whepUrl) faltan.push('VITE_PORTICO_WHEP_URL');
  if (!porticoEnv.panelUrl) faltan.push('VITE_PORTICO_PANEL_URL');
  return faltan;
}

// ── Geometría de la zona ────────────────────────────────────────────────────

/** Tamaño mínimo por lado de una zona, como fracción de la imagen. */
export const ZONA_MINIMA = 0.03;

export const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Rectángulo normalizado (x1<x2, y1<y2) y recortado a 0–1 a partir de dos puntos. */
export function cajaDesdePuntos(a: [number, number], b: [number, number]): Caja {
  const [ax, ay] = [clamp01(a[0]), clamp01(a[1])];
  const [bx, by] = [clamp01(b[0]), clamp01(b[1])];
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
}

export function zonaCumpleMinimo(caja: Caja): boolean {
  return caja[2] - caja[0] >= ZONA_MINIMA && caja[3] - caja[1] >= ZONA_MINIMA;
}

const pct = (n: number): string => `${Math.round(n * 100)}%`;

/** "x 0%–100% · y 40%–100%" */
export function formatearZona(zona: Caja): string {
  return `x ${pct(zona[0])}–${pct(zona[2])} · y ${pct(zona[1])}–${pct(zona[3])}`;
}
