import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import { Pencil, Check, X, DollarSign, AlertCircle, RefreshCw, Search, TrendingUp, Package, Shield } from 'lucide-react';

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
  MOTO: { nombre: 'Motocicletas', descripcion: 'Exentas por Ley 769/2002', tipo: 'exenta' },
  I: { nombre: 'Categoría I', descripcion: 'Automóviles con eje trasero llanta sencilla', tipo: 'estandar' },
  II: { nombre: 'Categoría II', descripcion: 'Buses, busetas y camiones 2 ejes (doble llanta)', tipo: 'estandar' },
  III: { nombre: 'Categoría III', descripcion: 'Camiones de 3 y 4 ejes', tipo: 'estandar' },
  IV: { nombre: 'Categoría IV', descripcion: 'Camiones de 5 ejes', tipo: 'estandar' },
  V: { nombre: 'Categoría V', descripcion: 'Camiones de 6 o más ejes', tipo: 'estandar' },
  IE_GRUA: { nombre: 'Eje Grúa', descripcion: 'Eje adicional tipo grúa o remolque auxiliar', tipo: 'especial' },
  IE_REMOLQUE: { nombre: 'Remolques', descripcion: 'Remolques adicionales acoplados', tipo: 'especial' },
  IE_CARGA_PESADA: { nombre: 'Carga Pesada', descripcion: 'Vehículos de carga pesada especial', tipo: 'especial' },
  IE_EXTRA_DIM: { nombre: 'Extra Dimensionado', descripcion: 'Maquinaria pesada y cargas sobredimensionadas', tipo: 'especial' },
  IE_RUTA_ESP: { nombre: 'Rutas Específicas', descripcion: 'Tarifas diferenciales por ruta autorizada', tipo: 'especial' },
  IE_ESCOLAR: { nombre: 'Transporte Escolar', descripcion: 'Buses escolares registrados', tipo: 'especial' },
  IE_OFICIAL: { nombre: 'Vehículos Oficiales', descripcion: 'Policía, Ejército, Bomberos (exentos)', tipo: 'exenta' },
  IE_DIPLOMATICO: { nombre: 'Diplomáticos', descripcion: 'Placas diplomáticas y consulares (exentos)', tipo: 'exenta' },
};

export function TarifasV2() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadTarifas();
  }, []);

  const loadTarifas = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('tarifas')
        .select('*')
        .is('vigencia_hasta', null)
        .order('categoria', { ascending: true });

      if (err) {
        console.error('Supabase error:', err);
        throw err;
      }

      console.log('Tarifas cargadas:', data);
      setTarifas(data || []);
    } catch (err: any) {
      console.error('Error completo:', err);
      setError(err.message || 'Error al cargar tarifas desde Supabase');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (tarifa: Tarifa) => {
    setEditingId(tarifa.id);
    setEditValue(String(tarifa.valor));
  };

  const handleSave = async (tarifa: Tarifa) => {
    setSaving(true);
    setError(null);
    try {
      await axios.put(`${API_URL}/tarifas/${tarifa.id}`, {
        categoria: tarifa.categoria,
        valor: Number(editValue),
        vigenciaDesde: tarifa.vigencia_desde,
        vigenciaHasta: tarifa.vigencia_hasta,
      }, { headers: authHeaders() });

      setSuccess(`Tarifa ${CATEGORIAS_DESC[tarifa.categoria]?.nombre || tarifa.categoria} actualizada exitosamente`);
      setTimeout(() => setSuccess(null), 3000);
      setEditingId(null);
      await loadTarifas();
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || 'Error al guardar la tarifa');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const formatCOP = (valor: number) =>
    valor === 0 ? 'EXENTA' : `$${valor.toLocaleString('es-CO')}`;

  const filteredTarifas = tarifas.filter(tarifa => {
    const info = CATEGORIAS_DESC[tarifa.categoria];
    if (!info) return false;

    return info.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
           info.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
           tarifa.categoria.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const estadisticas = {
    total: tarifas.length,
    activas: tarifas.filter(t => t.valor > 0).length,
    exentas: tarifas.filter(t => t.valor === 0).length,
    recaudoPotencial: tarifas.reduce((sum, t) => sum + t.valor, 0)
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header Estilo Editorial - Tipografía masiva */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-8 py-12">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
                Sistema de Peaje · Colombia 2026
              </p>
              <h1 className="text-[5rem] leading-none font-black tracking-tighter text-foreground">
                TARIFAS
              </h1>
              <div className="flex items-center gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary"></div>
                  <span className="text-sm text-muted-foreground">ANI Normativa</span>
                </div>
                <div className="h-4 w-px bg-border"></div>
                <span className="text-sm text-muted-foreground">
                  {estadisticas.total} categorías vigentes
                </span>
              </div>
            </div>
            <button
              onClick={loadTarifas}
              disabled={loading}
              className="px-6 py-3 bg-foreground text-background hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8">
        {/* Alerts */}
        {success && (
          <div className="mb-6 border-l-4 border-primary bg-primary/5 px-6 py-4">
            <div className="flex items-center gap-3">
              <Check className="size-5 text-primary" />
              <span className="text-sm font-medium text-foreground">{success}</span>
            </div>
          </div>
        )}
        {error && (
          <div className="mb-6 border-l-4 border-foreground bg-muted px-6 py-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="size-5 text-foreground" />
              <span className="text-sm font-medium text-foreground">{error}</span>
            </div>
          </div>
        )}

        {/* Layout Editorial de 2 columnas */}
        <div className="grid grid-cols-12 gap-8">

          {/* Columna principal - 70% */}
          <div className="col-span-12 lg:col-span-8">

            {/* Búsqueda minimalista */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-0 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filtrar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 bg-transparent border-b-2 border-border focus:border-primary outline-none transition-colors text-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            {/* Lista tipo Editorial/Newspaper */}
            {loading ? (
              <div className="py-24 text-center">
                <RefreshCw className="size-8 text-foreground animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Cargando...</p>
              </div>
            ) : filteredTarifas.length === 0 ? (
              <div className="py-24 text-center">
                <AlertCircle className="size-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-xl font-bold text-foreground">Sin resultados</p>
                <p className="text-sm text-muted-foreground mt-2">
                  {searchTerm ? 'Prueba otros términos' : 'No hay tarifas disponibles'}
                </p>
              </div>
            ) : (
              <div className="space-y-0">
                {filteredTarifas.map((tarifa, index) => {
                  const info = CATEGORIAS_DESC[tarifa.categoria];
                  if (!info) return null;

                  const isEditing = editingId === tarifa.id;
                  const isExenta = tarifa.valor === 0;

                  return (
                    <div
                      key={tarifa.id}
                      className="group border-b border-border last:border-0 py-6 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-6">

                        {/* Izquierda: Código editorial ajustado */}
                        <div className="w-16 flex-shrink-0">
                          <span className="text-lg font-black tracking-tight text-foreground/30 group-hover:text-primary/50 transition-colors block break-words">
                            {tarifa.categoria}
                          </span>
                        </div>

                        {/* Centro: Info */}
                        <div className="flex-1 space-y-1">
                          <h3 className="text-xl font-bold tracking-tight text-foreground">
                            {info.nombre}
                          </h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {info.descripcion}
                          </p>
                          <div className="flex items-center gap-4 pt-2">
                            <span className="text-xs uppercase tracking-wider text-muted-foreground">
                              {info.tipo === 'estandar' ? 'Estándar' : info.tipo === 'especial' ? 'Especial' : 'Exenta'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              Vigencia: {new Date(tarifa.vigencia_desde).toLocaleDateString('es-CO', {
                                year: 'numeric',
                                month: 'short'
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Derecha: Tarifa grande */}
                        <div className="w-64 flex-shrink-0 flex items-start justify-end gap-3">
                          {isEditing ? (
                            <>
                              <input
                                type="number"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="w-40 px-4 py-2 text-right text-xl font-bold bg-transparent border-b-2 border-primary focus:outline-none"
                              />
                              <button
                                onClick={() => handleSave(tarifa)}
                                disabled={saving}
                                className="p-2 hover:bg-primary/10 transition-all disabled:opacity-50"
                              >
                                <Check className="size-5 text-primary" />
                              </button>
                              <button
                                onClick={handleCancel}
                                className="p-2 hover:bg-muted transition-all"
                              >
                                <X className="size-5 text-muted-foreground" />
                              </button>
                            </>
                          ) : (
                            <>
                              <div className="text-right">
                                <p className={`text-2xl font-black tracking-tighter ${
                                  isExenta ? 'text-muted-foreground' : 'text-foreground'
                                }`}>
                                  {formatCOP(tarifa.valor)}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">COP</p>
                              </div>
                              <button
                                onClick={() => handleEdit(tarifa)}
                                className="p-2 hover:bg-muted transition-all opacity-0 group-hover:opacity-100"
                              >
                                <Pencil className="size-4 text-foreground" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar derecha - 30% - Stats */}
          <div className="col-span-12 lg:col-span-4">
            <div className="sticky top-8 space-y-6">

              {/* Stats con tipografía grande */}
              <div className="border-l-4 border-primary pl-6 py-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2">
                  Recaudo Potencial
                </p>
                <p className="text-4xl font-black tracking-tighter text-foreground">
                  ${estadisticas.recaudoPotencial.toLocaleString('es-CO')}
                </p>
                <p className="text-xs text-muted-foreground mt-2">Base anual</p>
              </div>

              <div className="h-px bg-border"></div>

              {/* Lista de stats minimalista */}
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Categorías</span>
                  <span className="text-3xl font-black tracking-tighter text-foreground">{estadisticas.total}</span>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Activas</span>
                  <span className="text-3xl font-black tracking-tighter text-foreground">{estadisticas.activas}</span>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Exentas</span>
                  <span className="text-3xl font-black tracking-tighter text-foreground">{estadisticas.exentas}</span>
                </div>
              </div>

              <div className="h-px bg-border"></div>

              {/* Info adicional */}
              <div className="text-xs text-muted-foreground leading-relaxed">
                <p className="mb-2">Tarifas reguladas bajo normativa ANI para el año 2026.</p>
                <p>Última actualización: {new Date().toLocaleDateString('es-CO')}</p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
