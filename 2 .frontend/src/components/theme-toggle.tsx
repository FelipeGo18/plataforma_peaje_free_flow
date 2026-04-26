import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/providers/theme-provider'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div className="flex items-center p-0.5 rounded-full border border-border bg-muted/30 shadow-sm w-fit">
      <button
        onClick={() => { if (isDark) toggleTheme() }}
        className={`flex items-center justify-center rounded-full transition-all duration-300 ease-out ${
          !isDark 
            ? 'bg-background text-foreground size-7 shadow-sm scale-100 ring-1 ring-border/50' 
            : 'text-muted-foreground hover:text-foreground size-7 scale-90 opacity-70 hover:opacity-100 hover:bg-muted/50'
        }`}
        aria-label="Activar Modo Claro"
      >
        <Sun className="size-3.5" strokeWidth={!isDark ? 2.5 : 2} />
      </button>

      <button
        onClick={() => { if (!isDark) toggleTheme() }}
        className={`flex items-center justify-center rounded-full transition-all duration-300 ease-out ${
          isDark 
            ? 'bg-foreground text-background size-7 shadow-sm scale-100 ring-1 ring-border/50' 
            : 'text-muted-foreground hover:text-foreground size-7 scale-90 opacity-70 hover:opacity-100 hover:bg-muted/50'
        }`}
        aria-label="Activar Modo Oscuro"
      >
        <Moon className="size-3.5" strokeWidth={isDark ? 2.5 : 2} />
      </button>
    </div>
  )
}
