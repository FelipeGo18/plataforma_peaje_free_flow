import { cn } from '@/lib/utils';
import { X, type LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';

type AlertVariant = 'info' | 'warning' | 'danger' | 'success';

interface AlertBannerProps {
  variant: AlertVariant;
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  dismissible?: boolean;
  className?: string;
}

const variantStyles: Record<AlertVariant, { bg: string; border: string; icon: string; text: string }> = {
  info: {
    bg: 'bg-info/5',
    border: 'border-info/20',
    icon: 'text-info',
    text: 'text-foreground',
  },
  warning: {
    bg: 'bg-warning/5',
    border: 'border-warning/20',
    icon: 'text-warning',
    text: 'text-foreground',
  },
  danger: {
    bg: 'bg-error/5',
    border: 'border-error/20',
    icon: 'text-error',
    text: 'text-foreground',
  },
  success: {
    bg: 'bg-success/5',
    border: 'border-success/20',
    icon: 'text-success',
    text: 'text-foreground',
  },
};

export function AlertBanner({
  variant,
  icon: Icon,
  title,
  description,
  action,
  dismissible = false,
  className,
}: AlertBannerProps) {
  const [visible, setVisible] = useState(true);
  const styles = variantStyles[variant];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className={cn(
            'border p-4 flex items-start gap-3',
            styles.bg,
            styles.border,
            className,
          )}
        >
          <Icon className={cn('size-5 shrink-0 mt-0.5', styles.icon)} />

          <div className="flex-1 min-w-0">
            <p className={cn('text-sm font-semibold', styles.text)}>{title}</p>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
          </div>

          {action && (
            <button
              onClick={action.onClick}
              className={cn(
                'text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-sm transition-all duration-150 active:scale-[0.97] shrink-0',
                variant === 'danger'
                  ? 'bg-error text-white hover:bg-error/90'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
            >
              {action.label}
            </button>
          )}

          {dismissible && (
            <button
              onClick={() => setVisible(false)}
              className="text-muted-foreground hover:text-foreground transition-colors duration-150 shrink-0"
            >
              <X className="size-4" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
