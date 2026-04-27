import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';

type StatVariant = 'default' | 'success' | 'warning' | 'danger';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  variant?: StatVariant;
  trend?: { value: string; positive: boolean };
  className?: string;
}

const variantStyles: Record<StatVariant, { icon: string; border: string }> = {
  default: {
    icon: 'bg-muted text-muted-foreground',
    border: 'border-border',
  },
  success: {
    icon: 'bg-success/10 text-success',
    border: 'border-success/20',
  },
  warning: {
    icon: 'bg-warning/10 text-warning',
    border: 'border-warning/20',
  },
  danger: {
    icon: 'bg-error/10 text-error',
    border: 'border-error/20',
  },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  variant = 'default',
  trend,
  className,
}: StatCardProps) {
  const styles = variantStyles[variant];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
      className={cn(
        'bg-card border p-5 flex flex-col gap-3 transition-shadow duration-200 hover:shadow-md',
        styles.border,
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <div className={cn('size-8 rounded-sm flex items-center justify-center', styles.icon)}>
          <Icon className="size-4" />
        </div>
      </div>

      <div className="flex items-end gap-2">
        <span className="text-2xl font-bold font-mono tracking-tight text-card-foreground">
          {value}
        </span>
        {trend && (
          <span
            className={cn(
              'text-xs font-semibold mb-0.5',
              trend.positive ? 'text-success' : 'text-error',
            )}
          >
            {trend.positive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>
    </motion.div>
  );
}
