import { useEffect, useState } from 'react'
import { CreditCard, Loader2, PartyPopper } from 'lucide-react'

interface PendingTransit {
  id: string
  fecha: string
  peaje: string
  placa: string
  categoria: string
  monto: number
}

function formatMoney(value: number) {
  return '$' + value.toLocaleString('es-CO')
}

export function PagosPendientes() {
  const [items, setItems] = useState<PendingTransit[]>([])
  const [loading, setLoading] = useState(true)
  const totalPendiente = items.reduce((total, item) => total + item.monto, 0)

  useEffect(() => {
    const cargarPendientes = async () => {
      try {
        setItems([])
      } finally {
        setLoading(false)
      }
    }

    cargarPendientes()
  }, [])

  if (loading) {
    return (
      <div className="min-h-[320px] flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pagos Pendientes</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Aquí se mostrarán los tránsitos pendientes cuando estén disponibles desde el backend.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total pendiente</p>
              <p className="text-2xl font-bold font-mono mt-2">{formatMoney(totalPendiente)}</p>
            </div>
            <CreditCard className="size-6 text-primary" />
          </div>
        </div>

        <div className="border border-border bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tránsitos pendientes</p>
          <p className="text-2xl font-bold font-mono mt-2">{items.length}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="border border-border bg-card p-12 flex flex-col items-center gap-4 text-center">
          <PartyPopper className="size-12 text-primary" />
          <div>
            <p className="text-lg font-bold text-foreground">No hay pagos pendientes</p>
            <p className="text-sm text-muted-foreground mt-1">
              Cuando se registren tránsitos sin pagar, aparecerán en este apartado.
            </p>
          </div>
        </div>
      ) : (
        <div className="border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                <th className="px-4 py-2.5 text-left font-semibold">Fecha</th>
                <th className="px-4 py-2.5 text-left font-semibold">Peaje</th>
                <th className="px-4 py-2.5 text-left font-semibold">Placa</th>
                <th className="px-4 py-2.5 text-center font-semibold">Categoría</th>
                <th className="px-4 py-2.5 text-right font-semibold">Monto</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{item.fecha}</td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{item.peaje}</td>
                  <td className="px-4 py-3 font-mono font-semibold">{item.placa}</td>
                  <td className="px-4 py-3 text-center">{item.categoria}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{formatMoney(item.monto)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}