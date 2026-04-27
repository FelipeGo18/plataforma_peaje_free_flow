import { cn } from '@/lib/utils';

type PlateSize = 'sm' | 'md' | 'lg';

interface VehiclePlateBadgeProps {
  plate: string;
  size?: PlateSize;
  className?: string;
}

const sizeStyles: Record<PlateSize, { container: string; text: string }> = {
  sm: { container: 'px-2 py-0.5', text: 'text-xs' },
  md: { container: 'px-3 py-1', text: 'text-sm' },
  lg: { container: 'px-4 py-1.5', text: 'text-base' },
};

/**
 * Visual representation of a Colombian vehicle plate.
 * Yellow reflective background, black border, monospace bold text.
 * Format: ABC 123
 */
export function VehiclePlateBadge({ plate, size = 'md', className }: VehiclePlateBadgeProps) {
  const styles = sizeStyles[size];

  // Format plate to uppercase with space: ABC123 → ABC 123
  const formatted = plate
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/^([A-Z]{3})(\d{3})$/, '$1 $2');

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center border-2 border-neutral-900 bg-amber-400 dark:bg-amber-500 rounded-[2px] shadow-sm',
        styles.container,
        className,
      )}
    >
      <span
        className={cn(
          'font-mono font-extrabold tracking-[0.15em] text-neutral-900 select-none leading-none',
          styles.text,
        )}
      >
        {formatted}
      </span>
    </div>
  );
}
