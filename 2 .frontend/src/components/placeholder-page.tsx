import { Construction } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
  description?: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Page header — consistent with panel style */}
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3 flex items-center gap-3">
          <div className="size-9 bg-primary text-primary-foreground flex items-center justify-center">
            <Construction className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Portal Cliente
            </p>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          </div>
        </div>
        {description && (
          <div className="px-5 py-3">
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        )}
      </div>

      {/* Under construction body */}
      <div className="border border-border bg-card px-5 py-20 flex flex-col items-center gap-4 text-center">
        <div className="size-12 border border-border flex items-center justify-center text-muted-foreground/40">
          <Construction className="size-6" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Página en construcción
          </p>
          <p className="text-xs text-muted-foreground/60 font-mono">
            Esta sección estará disponible próximamente.
          </p>
        </div>
      </div>
    </div>
  )
}
