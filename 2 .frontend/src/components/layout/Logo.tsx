import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  variant?: 'small' | 'full'
  showText?: boolean
}

export function Logo({ className, variant = 'full', showText = true }: LogoProps) {
  if (variant === 'small') {
    return (
      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className={cn("size-8", className)}
      >
        <rect x="25" y="30" width="50" height="12" rx="6" fill="currentColor" />
        <rect x="35" y="58" width="50" height="12" rx="6" fill="currentColor" />
      </svg>
    )
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="size-8 shrink-0"
      >
        <rect x="25" y="30" width="50" height="12" rx="6" fill="currentColor" />
        <rect x="35" y="58" width="50" height="12" rx="6" fill="currentColor" />
      </svg>
      {showText && (
        <span className="font-bold tracking-widest text-sm uppercase">
          Free Flow
        </span>
      )}
    </div>
  )
}
