import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import axios from 'axios'
import { authService } from '@/lib/auth'
import { ChevronLeft, ChevronRight, Wifi, Camera } from 'lucide-react'

interface Transito {
  id: string
  porticoId: string
  placa: string
  categoria: string
  monto: number
  estado: string
  timestamp: string
  imagenUrl?: string
  origenDeteccion: string
}

const estadoBadge: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  cobrado:    { label: 'Cobrado',    variant: 'default' },
  pendiente:  { label: 'Pendiente',  variant: 'secondary' },
  infraccion: { label: 'Infracción', variant: 'destructive' },
  exento:     { label: 'Exento',     variant: 'outline' },
  revertido:  { label: 'Revertido',  variant: 'outline' },
}

export function Historial() {
  const [transitos, setTransitos] = useState<Transito[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [page, setPage]           = useState(1)
  const pageSize = 20

  useEffect(() => {
    setLoading(true)
    setError(null)
    const token = authService.getToken()
    axios
      .get(`${import.meta.env.VITE_API_URL}/transitos/mis-transitos`, {
        params: { page, pageSize },
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((r) => setTransitos(r.data))
      .catch((e) => setError(`Error ${e?.response?.status ?? ''}: ${e?.response?.data?.message ?? e?.message ?? 'No se pudo cargar el historial'}`))
      .finally(() => setLoading(false))
  }, [page])

  const formatFecha = (ts: string) => {
    const date = new Date(ts.endsWith('Z') ? ts : ts + 'Z')
    return date.toLocaleString('es-CO', {
      timeZone: 'America/Bogota',
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  const formatMonto = (m: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(m)

  return (
    <div className="space-y-4">
      {loading && (
        <p className="text-sm text-muted-foreground">Cargando historial...</p>
      )}
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      {!loading && !error && transitos.length === 0 && (
        <p className="text-sm text-muted-foreground">No hay tránsitos registrados todavía.</p>
      )}
      {!loading && transitos.length > 0 && (
        <>
          <div className="rounded-lg border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">Fecha</th>
                  <th className="px-4 py-3 text-left">Placa</th>
                  <th className="px-4 py-3 text-left">Pórtico</th>
                  <th className="px-4 py-3 text-left">Tipo</th>
                  <th className="px-4 py-3 text-left">Estado</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transitos.map((t) => {
                  const badge = estadoBadge[t.estado] ?? { label: t.estado, variant: 'outline' as const }
                  const esRfid = t.origenDeteccion === 'rfid'
                  return (
                    <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 tabular-nums text-muted-foreground whitespace-nowrap">
                        {formatFecha(t.timestamp)}
                      </td>
                      <td className="px-4 py-3 font-mono font-medium">{t.placa}</td>
                      <td className="px-4 py-3 text-muted-foreground">{t.porticoId}</td>
                      <td className="px-4 py-3">
                        {esRfid
                          ? <span className="flex items-center gap-1 text-xs text-blue-400"><Wifi className="size-3" />RFID</span>
                          : <span className="flex items-center gap-1 text-xs text-muted-foreground"><Camera className="size-3" />Cámara</span>
                        }
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">
                        {formatMonto(t.monto)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Página {page}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={transitos.length < pageSize} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
