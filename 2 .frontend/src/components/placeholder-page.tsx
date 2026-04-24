interface PlaceholderPageProps {
  title: string
  description?: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      <div className="mt-6 border border-border bg-surface p-8 flex items-center justify-center">
        <span className="text-sm text-muted-foreground font-mono uppercase tracking-widest">
          En construcción
        </span>
      </div>
    </div>
  )
}
