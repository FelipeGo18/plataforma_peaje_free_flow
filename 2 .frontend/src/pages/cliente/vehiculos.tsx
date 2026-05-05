import { useEffect, useState } from 'react';
import { Car, Plus, Pencil, Trash2, X, Check, AlertCircle } from 'lucide-react';
import { vehiculosService, CATEGORIAS, type Vehiculo, type CreateVehiculoPayload } from '@/lib/vehiculos';

const EMPTY_FORM: CreateVehiculoPayload = { placa: '', marca: '', modelo: '', anio: new Date().getFullYear(), categoria: 'I' };

export function Vehiculos() {
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Vehiculo | null>(null);
  const [form, setForm] = useState<CreateVehiculoPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setVehiculos(await vehiculosService.getAll());
    } catch {
      setError('No se pudieron cargar los vehículos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setFormError(null); setShowModal(true); };
  const openEdit = (v: Vehiculo) => { setEditing(v); setForm({ placa: v.placa, marca: v.marca, modelo: v.modelo, anio: v.anio, categoria: v.categoria }); setFormError(null); setShowModal(true); };

  const handleSave = async () => {
    setFormError(null);
    if (!form.placa || !form.marca || !form.modelo || !form.anio) {
      setFormError('Completa todos los campos.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await vehiculosService.update(editing.id, form);
      } else {
        await vehiculosService.create(form);
      }
      setShowModal(false);
      load();
    } catch (e: any) {
      setFormError(e?.response?.data?.message ?? 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este vehículo?')) return;
    try {
      await vehiculosService.delete(id);
      load();
    } catch {
      setError('No se pudo eliminar el vehículo.');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
              <Car className="size-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Portal Cliente</p>
              <h1 className="text-2xl font-bold tracking-tight">Mis Vehículos</h1>
            </div>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="size-4" /> Agregar vehículo
          </button>
        </div>
        <div className="px-5 py-3">
          <p className="text-sm text-muted-foreground">Placas registradas en tu cuenta. Máximo 5 vehículos.</p>
        </div>
      </div>

      {/* Error global */}
      {error && (
        <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-4 py-3 text-sm">
          <AlertCircle className="size-4 shrink-0" /> {error}
        </div>
      )}

      {/* Lista */}
      {loading ? (
        <div className="border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Cargando vehículos...</div>
      ) : vehiculos.length === 0 ? (
        <div className="border border-border bg-card px-5 py-12 flex flex-col items-center gap-3 text-center">
          <Car className="size-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No tienes vehículos registrados.</p>
          <button onClick={openAdd} className="text-sm text-primary underline underline-offset-2">Agregar tu primer vehículo</button>
        </div>
      ) : (
        <div className="border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Placa</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Vehículo</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Año</th>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">Categoría</th>
                <th className="px-4 py-3 text-right font-mono text-xs uppercase tracking-wider text-muted-foreground">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {vehiculos.map((v, i) => (
                <tr key={v.id} className={`border-b border-border last:border-0 ${i % 2 === 0 ? '' : 'bg-muted/20'}`}>
                  <td className="px-4 py-3 font-mono font-bold tracking-widest">{v.placa}</td>
                  <td className="px-4 py-3">{v.marca} {v.modelo}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.anio}</td>
                  <td className="px-4 py-3">
                    <span className="border border-border px-2 py-0.5 text-xs font-mono">CAT {v.categoria}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(v)} className="p-1.5 hover:bg-muted rounded transition-colors" title="Editar">
                        <Pencil className="size-4 text-muted-foreground" />
                      </button>
                      <button onClick={() => handleDelete(v.id)} className="p-1.5 hover:bg-destructive/10 rounded transition-colors" title="Eliminar">
                        <Trash2 className="size-4 text-destructive" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal agregar/editar */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border w-full max-w-md mx-4">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between">
              <h2 className="font-bold">{editing ? 'Editar vehículo' : 'Agregar vehículo'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-muted rounded"><X className="size-4" /></button>
            </div>
            <div className="px-5 py-4 flex flex-col gap-4">
              {formError && (
                <div className="flex items-center gap-2 border border-destructive/50 bg-destructive/10 text-destructive px-3 py-2 text-sm">
                  <AlertCircle className="size-4 shrink-0" /> {formError}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Placa *</label>
                <input
                  className="border border-border bg-background px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                  placeholder="ABC123"
                  maxLength={6}
                  value={form.placa}
                  disabled={!!editing}
                  onChange={e => setForm(f => ({ ...f, placa: e.target.value.toUpperCase() }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Marca *</label>
                  <input className="border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Toyota" value={form.marca} onChange={e => setForm(f => ({ ...f, marca: e.target.value }))} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Modelo *</label>
                  <input className="border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Hilux" value={form.modelo} onChange={e => setForm(f => ({ ...f, modelo: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Año *</label>
                  <input type="number" className="border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary" min={1990} max={new Date().getFullYear() + 1} value={form.anio} onChange={e => setForm(f => ({ ...f, anio: Number(e.target.value) }))} />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Categoría *</label>
                  <select className="border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary" value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
                    {CATEGORIAS.map(c => <option key={c} value={c}>Categoría {c}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="border-t border-border px-5 py-4 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm border border-border hover:bg-muted transition-colors">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60">
                <Check className="size-4" /> {saving ? 'Guardando...' : (editing ? 'Guardar cambios' : 'Agregar')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
