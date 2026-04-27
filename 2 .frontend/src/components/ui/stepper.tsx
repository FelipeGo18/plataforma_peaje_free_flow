import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { motion } from 'motion/react';

export interface StepperStep {
  id: number;
  label: string;
  description?: string;
}

interface StepperProps {
  steps: StepperStep[];
  currentStep: number;
  className?: string;
}

export function Stepper({ steps, currentStep, className }: StepperProps) {
  return (
    <div className={cn('flex items-center gap-0', className)}>
      {steps.map((step, index) => {
        const isCompleted = currentStep > step.id;
        const isActive = currentStep === step.id;
        const isLast = index === steps.length - 1;

        return (
          <div key={step.id} className="flex items-center flex-1 last:flex-initial">
            {/* Step indicator */}
            <div className="flex flex-col items-center gap-1.5">
              <motion.div
                initial={false}
                animate={{
                  scale: isActive ? 1 : 0.9,
                  backgroundColor: isCompleted
                    ? 'var(--success)'
                    : isActive
                      ? 'var(--primary)'
                      : 'var(--muted)',
                }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className={cn(
                  'size-9 rounded-sm flex items-center justify-center font-mono text-sm font-bold transition-shadow duration-200',
                  isActive && 'shadow-md shadow-primary/25',
                )}
              >
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <Check className="size-4 text-white" />
                  </motion.div>
                ) : (
                  <span
                    className={cn(
                      isActive ? 'text-primary-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {step.id}
                  </span>
                )}
              </motion.div>

              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    'text-xs font-semibold uppercase tracking-wider whitespace-nowrap',
                    isActive
                      ? 'text-foreground'
                      : isCompleted
                        ? 'text-success'
                        : 'text-muted-foreground',
                  )}
                >
                  {step.label}
                </span>
                {step.description && (
                  <span className="text-[10px] text-muted-foreground hidden sm:block">
                    {step.description}
                  </span>
                )}
              </div>
            </div>

            {/* Connector line */}
            {!isLast && (
              <div className="flex-1 h-px mx-3 mt-[-20px] relative overflow-hidden">
                <div className="absolute inset-0 bg-border" />
                <motion.div
                  initial={false}
                  animate={{ scaleX: isCompleted ? 1 : 0 }}
                  transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-0 bg-success origin-left"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
