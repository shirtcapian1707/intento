import { ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AppLogo({ className, textClassName }: { className?: string; textClassName?: string }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 font-headline font-bold tracking-tight text-primary',
        className
      )}
    >
      <div className="bg-primary text-primary-foreground rounded-lg p-2">
        <ClipboardList className="size-6" />
      </div>
      <span className={cn('text-xl', textClassName)}>SISTEMA VOM</span>
    </div>
  );
}
