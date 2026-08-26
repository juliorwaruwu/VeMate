import { cn } from '@/lib/utils';

export type BadgeTone = 'primary' | 'gray' | 'success' | 'warning' | 'violet' | 'sky' | 'rose' | 'amber';

const toneClasses: Record<BadgeTone, string> = {
  primary:
    'bg-primary-50 text-primary-700 ring-primary-200/70 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/25',
  gray: 'bg-soft text-muted ring-line dark:text-slate-300',
  success:
    'bg-emerald-50 text-emerald-700 ring-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
  warning:
    'bg-amber-50 text-amber-700 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
  violet:
    'bg-violet-50 text-violet-700 ring-violet-200/70 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/25',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200/70 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25',
  rose:
    'bg-rose-50 text-rose-700 ring-rose-200/70 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
  amber:
    'bg-amber-50 text-amber-700 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export default function Badge({ tone = 'gray', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

export { Badge };

const subjectTones: Record<string, BadgeTone> = {
  mathematics: 'primary',
  math: 'primary',
  physics: 'violet',
  chemistry: 'success',
};

export function SubjectBadge({ subject, className }: { subject?: string | null; className?: string }) {
  if (!subject) return null;
  const tone = subjectTones[subject.toLowerCase()] ?? 'sky';
  return (
    <Badge tone={tone} className={className}>
      {subject}
    </Badge>
  );
}
