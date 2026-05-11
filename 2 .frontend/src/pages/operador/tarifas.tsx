import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import { cn } from '@/lib/utils';
import { Pencil, Check, X, AlertCircle, RefreshCw, Search } from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5087/api';
function authHeaders() { return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }; }

interface Tarifa {
  id: string;
  categoria: string;
  valor: number;
  vigencia_desde: string;
  vigencia_hasta?: string;
  portico_id?: string;
}

const CATEGORIAS_DESC: Record<string, { nombre: string; descripcion: string; tipo: 'estandar' | 'especial' | 'exenta' }> = {
  MOTO:            { nombre: 'Motocicletas',       descripcion: 'Exentas por Ley 769/2002',                           tipo: 'exenta'   },
  I:               { nombre: 'Categoría I',         descripcion: 'Automóviles con eje trasero llanta sencilla',        tipo: 'estandar' },
  II:              { nombre: 'Categoría II',         descripcion: 'Buses, busetas y camiones 2 ejes (doble llanta)',    tipo: 'estandar' },
  III:             { nombre: 'Categoría III',        descripcion: 'Camiones de 3 y 4 ejes',                            tipo: 'estandar' },
  IV:              { nombre: 'Categoría IV',         descripcion: 'Camiones de 5 ejes',                                tipo: 'estandar' },
  V:               { nombre: 'Categoría V',          descripcion: 'Camiones de 6 o más ejes',                          tipo: 'estandar' },
  IE_GRUA:         { nombre: 'Eje Grúa',             descripcion: 'Eje adicional tipo grúa o remolque auxiliar',       tipo: 'especial' },
  IE_REMOLQUE:     { nombre: 'Remolques',            descripcion: 'Remolques adicionales acoplados',                   tipo: 'especial' },
  IE_CARGA_PESADA: { nombre: 'Carga Pesada',         descripcion: 'Vehículos de carga pesada especial',                tipo: 'especial' },
  IE_EXTRA_DIM:    { nombre: 'Extra Dimensionado',   descripcion: 'Maquinaria pesada y cargas sobredimensionadas',     tipo: 'especial' },
  IE_RUTA_ESP:     { nombre: 'Rutas Específicas',    descripcion: 'Tarifas diferenciales por ruta autorizada',         tipo: 'especial' },
  IE_ESCOLAR:      { nombre: 'Transporte Escolar',   descripcion: 'Buses escolares registrados',                      tipo: 'especial' },
  IE_OFICIAL:      { nombre: 'Vehículos Oficiales',  descripcion: 'Policía, Ejército, Bomberos (exentos)',             tipo: 'exenta'   },
  IE_DIPLOMATICO:  { nombre: 'Diplomáticos',         descripcion: 'Placas diplomáticas y consulares (exentos)',        tipo: 'exenta'   },
};

const TIPO_META = {
  estandar: { label: 'Estándar', color: 'text-foreground bg-muted border-border' },
  especial:  { label: 'Especial', color: 'text-foreground bg-muted border-border' },
  exenta:    { label: 'Exenta',   color: 'text-muted-foreground bg-muted/50 border-border' },
} as const;

export function TarifasV2() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);

  const editRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadTarifas(); }, []);

  // Click outside detector
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (editRef.current && !editRef.current.contains(event.target as Node)) {
        handleCancel();
      }
    }
    if (editingId) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editingId]);

  const loadTarifas = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('tarifas')
        .select('*')
        .is('vigencia_hasta', null)
        .order('categoria', { ascending: true });
      if (err) throw err;
      setTarifas(data || []);
    } catch (err: any) {
      setError(err.message || 'Error al cargar tarifas desde Supabase');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (tarifa: Tarifa) => {
    setEditingId(tarifa.id);
    setEditValue(String(tarifa.valor));
    setShowConfirm(false);
  };

  const handleSaveClick = () => {
    setShowConfirm(true);
  };

  const handleConfirmSave = async (tarifa: Tarifa) => {
    setSaving(true);
    setError(null);
    try {
      await axios.put(`${API_URL}/tarifas/${tarifa.id}`, {
        categoria: tarifa.categoria,
        valor: Number(editValue),
        vigenciaDesde: tarifa.vigencia_desde,
        vigenciaHasta: tarifa.vigencia_hasta,
      }, { headers: authHeaders() });
      setSuccess(`Tarifa ${CATEGORIAS_DESC[tarifa.categoria]?.nombre || tarifa.categoria} actualizada`);
      setTimeout(() => setSuccess(null), 3000);
      setEditingId(null);
      setShowConfirm(false);
      await loadTarifas();
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => { 
    setEditingId(null); 
    setEditValue(''); 
    setShowConfirm(false);
  };

  const formatCOP = (valor: number) =>
    valor === 0 ? 'EXENTA' : `$${valor.toLocaleString('es-CO')}`;

  const filteredTarifas = tarifas.filter(tarifa => {
    const info = CATEGORIAS_DESC[tarifa.categoria];
    if (!info) return false;
    const q = searchTerm.toLowerCase();
    return info.nombre.toLowerCase().includes(q) ||
           info.descripcion.toLowerCase().includes(q) ||
           tarifa.categoria.toLowerCase().includes(q);
  });

  const estadisticas = {
    total:   tarifas.length,
    activas: tarifas.filter(t => t.valor > 0).length,
    exentas: tarifas.filter(t => t.valor === 0).length,
  };

  return (
    <div className="min-h-screen bg-background">

      {/* ── Header ── */}
      <div className="border-b border-border">
        <div className="px-8 py-10">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
                Sistema de Peaje · Colombia 2026
              </p>
              <h1 className="text-[4rem] leading-none font-black tracking-tighter text-foreground">
                TARIFAS
              </h1>
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span className="text-xs text-muted-foreground">ANI Normativa</span>
                </div>
                <div className="h-3 w-px bg-border" />
                <span className="text-xs text-muted-foreground">
                  {estadisticas.total} categorías vigentes
                </span>
              </div>
            </div>
            <button
              onClick={loadTarifas}
              disabled={loading}
              className="px-5 py-2.5 bg-foreground text-background hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center gap-2 text-sm font-medium"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats bar horizontal ── */}
      <div className="border-b border-border bg-muted/20">
        <div className="px-8 py-4 grid grid-cols-3 divide-x divide-border max-w-lg">
          <div className="pr-8">
            <p className="text-xs text-muted-foreground mb-0.5">Total categorías</p>
            <p className="text-2xl font-black tracking-tighter text-foreground">{estadisticas.total}</p>
          </div>
          <div className="px-8">
            <p className="text-xs text-muted-foreground mb-0.5">Con tarifa activa</p>
            <p className="text-2xl font-black tracking-tighter text-foreground">{estadisticas.activas}</p>
          </div>
          <div className="pl-8">
            <p className="text-xs text-muted-foreground mb-0.5">Exentas</p>
            <p className="text-2xl font-black tracking-tighter text-muted-foreground">{estadisticas.exentas}</p>
          </div>
        </div>
      </div>

      <div className="px-8 py-8">
        {/* Alerts */}
        {success && (
          <div className="mb-6 border-l-4 border-primary bg-primary/5 px-5 py-3 flex items-center gap-3">
            <Check className="size-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-foreground">{success}</span>
          </div>
        )}
        {error && (
          <div className="mb-6 border-l-4 border-destructive bg-destructive/5 px-5 py-3 flex items-center gap-3">
            <AlertCircle className="size-4 text-destructive shrink-0" />
            <span className="text-sm font-medium text-foreground">{error}</span>
          </div>
        )}

        {/* ── Búsqueda ── */}
        <div className="mb-6 relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar categoría..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-card border border-border focus:border-primary outline-none transition-colors text-sm text-foreground placeholder:text-muted-foreground rounded"
          />
        </div>

        {/* ── Tabla ── */}
        {loading ? (
          <div className="py-24 text-center">
            <RefreshCw className="size-8 text-foreground animate-spin mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">Cargando tarifas...</p>
          </div>
        ) : filteredTarifas.length === 0 ? (
          <div className="py-24 text-center">
            <AlertCircle className="size-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-bold text-foreground">Sin resultados</p>
            <p className="text-sm text-muted-foreground mt-1">
              {searchTerm ? 'Prueba otros términos' : 'No hay tarifas disponibles'}
            </p>
          </div>
        ) : (
          <>
            {/* Cabecera de tabla */}
            <div className="grid grid-cols-[160px_1fr_200px_80px] gap-4 px-4 pb-2 border-b border-border">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-bold">Código</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-bold">Categoría</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-bold text-right">Tarifa</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-bold text-center">Tipo</span>
            </div>

            {/* Filas */}
            <div className="space-y-1 mt-2">
              {filteredTarifas.map((tarifa) => {
                const info = CATEGORIAS_DESC[tarifa.categoria];
                if (!info) return null;
                const isEditing = editingId === tarifa.id;
                const isExenta = tarifa.valor === 0;
                const meta = TIPO_META[info.tipo];

                return (
                  <div
                    key={tarifa.id}
                    ref={isEditing ? editRef : null}
                    className={cn(
                      "group grid grid-cols-[160px_1fr_200px_80px] gap-4 items-center px-4 py-2 border-b border-border last:border-0 transition-all",
                      isEditing ? "bg-primary/5 ring-2 ring-primary/20 z-10 relative" : "hover:bg-muted/30"
                    )}
                  >
                    {/* Código */}
                    <div className="font-mono text-[11px] text-muted-foreground/60 group-hover:text-primary/70 transition-colors truncate" title={tarifa.categoria}>
                      {tarifa.categoria}
                    </div>

                    {/* Nombre + descripción */}
                    <div>
                      <p className="font-bold text-foreground text-[13px] leading-tight">{info.nombre}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed truncate">{info.descripcion}</p>
                      <p className="text-[9px] text-muted-foreground/50 mt-1">
                        Vigente desde {new Date(tarifa.vigencia_desde).toLocaleDateString('es-CO', { year: 'numeric', month: 'short' })}
                      </p>
                    </div>

                    {/* Tarifa */}
                    <div className="flex items-center justify-end gap-2 min-w-[220px]">
                      {isEditing ? (
                        <div className="flex flex-col items-end gap-1 relative">
                            <div className="relative flex items-center">
                              <span className="absolute left-3 text-muted-foreground/60 text-sm font-medium">$</span>
                              <input
                                type="number"
                                value={editValue}
                                onChange={(e) => {
                                  setEditValue(e.target.value);
                                  setShowConfirm(false);
                                }}
                                className="w-32 pl-7 pr-3 py-1.5 text-right text-sm font-bold bg-background border border-primary focus:outline-none rounded focus:ring-2 focus:ring-primary/20 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                autoFocus
                              />
                            </div>
                            
                            {!showConfirm ? (
                              <button
                                onClick={handleSaveClick}
                                className="mt-1 px-3 py-1 bg-primary text-primary-foreground rounded text-[10px] font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-sm"
                              >
                                Guardar
                              </button>
                            ) : (
                              <div className="absolute top-0 right-0 z-50 flex items-center gap-2 animate-in fade-in zoom-in-95 bg-primary p-2 rounded shadow-xl ring-2 ring-background min-w-max">
                                <span className="text-[10px] font-bold text-primary-foreground uppercase tracking-wider">¿Confirmar cambio?</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleConfirmSave(tarifa)}
                                    disabled={saving}
                                    className="px-2 py-1 bg-background text-[10px] font-black text-primary rounded hover:bg-muted transition-colors"
                                  >
                                    {saving ? '...' : 'SÍ, GUARDAR'}
                                  </button>
                                  <button
                                    onClick={() => setShowConfirm(false)}
                                    className="p-1 hover:bg-white/10 rounded transition-colors text-primary-foreground"
                                  >
                                    <X className="size-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                        </div>
                      ) : (
                        <>
                          <div className="text-right">
                            <p className={`text-base font-bold tracking-tight ${isExenta ? 'text-muted-foreground/50' : 'text-foreground'}`}>
                              {formatCOP(tarifa.valor)}
                            </p>
                            {!isExenta && <p className="text-[9px] text-muted-foreground/50 leading-none">COP</p>}
                          </div>
                          <button
                            onClick={() => handleEdit(tarifa)}
                            className="p-1.5 hover:bg-muted rounded transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Pencil className="size-3.5 text-foreground" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Badge tipo */}
                    <div className="flex justify-center">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded border ${meta.color}`}>
                        {meta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer info */}
            <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
              <p className="text-xs text-muted-foreground/60">
                Tarifas reguladas bajo normativa ANI 2026
              </p>
              <p className="text-xs text-muted-foreground/60">
                Actualizado: {new Date().toLocaleDateString('es-CO')}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
