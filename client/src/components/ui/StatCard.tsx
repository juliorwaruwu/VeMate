import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

export type StatTone = 'primary' | 'sky' | 'violet' | 'success' | 'warning' | 'rose';

const chipClasses: Record<StatTone, string> = {
  primary: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400',
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: StatTone;
  className?: string;
}

export default function StatCard({ icon: Icon, label, value, sub, tone = 'primary', className }: StatCardProps) {
  return (
    <div
      className={cn(
        'bg-card border border-line rounded-xl shadow-card p-5 transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', chipClasses[tone])}>
          <Icon className="w-4.5 h-4.5" />
        </div>
        <p className="text-sm font-medium text-muted truncate">{label}</p>
      </div>
      <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-ink truncate">{value}</p>
      {sub && <p className="mt-1 text-xs text-faint">{sub}</p>}
    </div>
  );
}
