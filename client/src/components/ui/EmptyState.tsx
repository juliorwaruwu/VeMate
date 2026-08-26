import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('text-center py-16 animate-fade-up', className)}>
      <div className="w-14 h-14 rounded-2xl bg-soft text-faint flex items-center justify-center mx-auto mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-base font-semibold text-ink">{title}</p>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export { EmptyState };
