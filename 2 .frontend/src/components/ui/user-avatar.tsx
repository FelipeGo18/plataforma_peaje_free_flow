import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface UserAvatarProps {
  name: string;
  email?: string;
  imageSrc?: string;
  size?: 'sm' | 'md' | 'lg';
  showEmail?: boolean;
  className?: string;
}

const sizeMap = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
};

const textSizeMap = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function UserAvatar({
  name,
  email,
  imageSrc,
  size = 'md',
  showEmail = false,
  className,
}: UserAvatarProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <Avatar className={cn(sizeMap[size], 'rounded-sm border border-border')}>
        <AvatarImage src={imageSrc} alt={name} />
        <AvatarFallback className="rounded-sm bg-primary/10 text-primary font-mono font-bold text-xs">
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col min-w-0">
        <span className={cn('font-semibold text-foreground truncate', textSizeMap[size])}>
          {name}
        </span>
        {showEmail && email && (
          <span className="text-xs text-muted-foreground truncate">{email}</span>
        )}
      </div>
    </div>
  );
}
