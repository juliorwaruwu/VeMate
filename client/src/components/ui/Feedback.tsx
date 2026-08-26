import { cn } from '@/lib/utils';

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success'; children: React.ReactNode }) {
  const tones = {
    error:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/25',
    info: 'bg-primary-50 text-primary-700 border-primary-200/80 dark:bg-primary-500/10 dark:text-primary-300 dark:border-primary-500/25',
    success:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25',
  };
  return (
    <div className={cn('text-sm px-4 py-3 rounded-lg border animate-fade-in', tones[tone])} role="alert">
      {children}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-soft', className)} />;
}
