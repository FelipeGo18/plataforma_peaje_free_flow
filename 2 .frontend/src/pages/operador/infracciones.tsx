import { useEffect, useState } from 'react';
import axios from 'axios';
import { AlertTriangle, AlertCircle, Check, ChevronDown } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Infraccion {
  id: string; transitoId: string; placa: string;
  imagenUrl?: string; estado: string; creadoEn: string;
}

const ESTADOS = ['pendiente', 'pagada', 'apelada'];
const ESTADO_BADGE: Record<string, string> = {
  pendiente: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  pagada:    'bg-green-500/10 text-green-600 border-green-500/30',
  apelada:   'bg-blue-500/10 text-blue-600 border-blue-500/30',
};

export function Infracciones() {
  const [infracciones, setInfracciones] = useState<Infraccion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState('');
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = filtro ? { estado: filtro } : {};
      const res = await axios.get(`${API_URL}/infracciones`, { headers: authHeaders(), params });
      setInfracciones(res.data);
    } catch { setError('No se pudieron cargar las infracciones.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filtro]);

  const handleEstado = async (id: string, nuevoEstado: string) => {
    try {
      await axios.patch(`${API_URL}/infracciones/${id}/estado`, { estado: nuevoEstado }, { headers: authHeaders() });
      setSuccess(`Infracción actualizada a "${nuevoEstado}".`);
      setTimeout(() => setSuccess(null), 3000);
      load();
    } catch { setError('No se pudo actualizar el estado.'); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 bg-destructive text-destructive-foreground flex items-center justify-center">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Operador</p>
              <h1 className="text-2xl font-bold tracking-tight">Infracciones</h1>
            </div>
          </div>
          <div className="relative">
            <select
              value={filtro}
              onChange={e => setFiltro(e.target.value)}
              className="border border-border bg-background pl-3 pr-8 py-2 text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map(e => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">Vehículos sin cuenta registrada o saldo insuficiente que cruzaron el pórtico.</p>
        </div>
      </div>

      {success && <div className="flex items-center gap-2 border border-green-500/50 bg-green-500/10 text-green-600 px-4 py-3 text-sm"><Check className="size-4" /> {success}</div>}
      {error && <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm"><AlertCircle className="size-4" /> {error}</div>}

      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Cargando infracciones...</div>
      ) : infracciones.length === 0 ? (
        <div className="border border-border bg-card px-5 py-12 flex flex-col items-center gap-3 text-center">
          <Check className="size-10 text-green-500/40" />
          <p className="text-sm text-muted-foreground">No hay infracciones{filtro ? ` con estado "${filtro}"` : ''}.</p>
        </div>
      ) : (
        <div className="border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Foto</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Placa</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Tránsito ID</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Fecha</th>
                <th className="px-4 py-3 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">Estado</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Acción</th>
              </tr>
            </thead>
            <tbody>
              {infracciones.map((inf, i) => (
                <tr key={inf.id} className={`border-b border-border last:border-0 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="px-4 py-3">
                    {inf.imagenUrl ? (
                      <a href={inf.imagenUrl} target="_blank" rel="noreferrer">
                        <img src={inf.imagenUrl} alt={`Foto placa ${inf.placa}`} className="h-10 w-16 object-cover border border-border rounded opacity-90 hover:opacity-100 transition-opacity" />
                      </a>
                    ) : (
                      <div className="h-10 w-16 bg-muted/50 border border-border border-dashed rounded flex items-center justify-center text-[10px] text-muted-foreground">
                        Sin foto
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold tracking-widest">{inf.placa}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{inf.transitoId.slice(0, 8)}…</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(inf.creadoEn).toLocaleString('es-CO')}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`border px-2 py-0.5 text-xs font-mono capitalize ${ESTADO_BADGE[inf.estado] ?? 'border-border'}`}>
                      {inf.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={inf.estado}
                      onChange={e => handleEstado(inf.id, e.target.value)}
                      className="border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      {ESTADOS.map(e => <option key={e} value={e}>{e.charAt(0).toUpperCase() + e.slice(1)}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
