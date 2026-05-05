import { useEffect, useState } from 'react';
import axios from 'axios';
import { Tag, Pencil, AlertCircle, Check, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Tarifa { id: string; categoria: string; valor: number; vigenciaDesde: string; vigenciaHasta?: string; }

const CATEGORIAS_DESC: Record<string, string> = {
  I: 'Automóviles, camionetas, microbuses',
  II: 'Buses y busetas',
  III: 'Camiones 2 ejes',
  IV: 'Camiones 3 ejes',
  V: 'Camiones 4 ejes',
  VI: 'Camiones 5 ejes',
  VII: 'Camiones 6+ ejes',
};

export function Tarifas() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Tarifa | null>(null);
  const [newValor, setNewValor] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/tarifas`);
      setTarifas(res.data);
    } catch { setError('No se pudieron cargar las tarifas.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleEdit = (t: Tarifa) => { setEditing(t); setNewValor(String(t.valor)); };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await axios.put(`${API_URL}/tarifas/${editing.id}`, {
        categoria: editing.categoria,
        valor: Number(newValor),
        vigenciaDesde: editing.vigenciaDesde,
        vigenciaHasta: editing.vigenciaHasta,
      }, { headers: authHeaders() });
      setEditing(null);
      setSuccess(`Tarifa categoría ${editing.categoria} actualizada.`);
      setTimeout(() => setSuccess(null), 3000);
      load();
    } catch (e: any) { setError(e?.response?.data?.message ?? 'Error al guardar.'); }
    finally { setSaving(false); }
  };

  const formatCOP = (v: number) => `$${v.toLocaleString('es-CO')}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center gap-3">
          <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center"><Tag className="size-5" /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Operador</p>
            <h1 className="text-2xl font-bold tracking-tight">Tarifas Vigentes</h1>
          </div>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">Tarifas colombianas 2025 (Resolución ANI). Haz clic en el ícono para editar un valor.</p>
        </div>
      </div>

      {success && <div className="flex items-center gap-2 border border-green-500/50 bg-green-500/10 text-green-600 px-4 py-3 text-sm"><Check className="size-4" /> {success}</div>}
      {error && <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm"><AlertCircle className="size-4" /> {error}</div>}

      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Cargando tarifas...</div>
      ) : tarifas.length === 0 ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
          No hay tarifas en la base de datos. Se usarán las tarifas por defecto (2025) al procesar tránsitos.
        </div>
      ) : (
        <div className="border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Cat.</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Descripción</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Valor COP</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Desde</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody>
              {tarifas.map((t, i) => (
                <tr key={t.id} className={`border-b border-border last:border-0 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="px-4 py-3"><span className="border border-border px-2 py-0.5 text-xs font-mono font-bold">CAT {t.categoria}</span></td>
                  <td className="px-4 py-3 text-muted-foreground">{CATEGORIAS_DESC[t.categoria] ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    {editing?.id === t.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <input type="number" className="border border-border bg-background px-2 py-1 text-sm w-24 text-right focus:outline-none focus:ring-1 focus:ring-primary" value={newValor} onChange={e => setNewValor(e.target.value)} />
                        <button onClick={handleSave} disabled={saving} className="p-1 hover:bg-green-500/10 rounded"><Check className="size-4 text-green-600" /></button>
                        <button onClick={() => setEditing(null)} className="p-1 hover:bg-muted rounded"><X className="size-4 text-muted-foreground" /></button>
                      </div>
                    ) : formatCOP(t.valor)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">{new Date(t.vigenciaDesde).toLocaleDateString('es-CO')}</td>
                  <td className="px-4 py-3 text-right">
                    {editing?.id !== t.id && (
                      <button onClick={() => handleEdit(t)} className="p-1.5 hover:bg-muted rounded transition-colors"><Pencil className="size-4 text-muted-foreground" /></button>
                    )}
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
