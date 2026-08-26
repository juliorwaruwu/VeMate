import { cn } from '@/lib/utils';

export const inputStyles = cn(
  'w-full rounded-lg border border-line-strong bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-faint',
  'transition-shadow duration-150',
  'focus:outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-500/15',
  'disabled:opacity-50'
);

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-sm font-medium text-ink mb-1.5', className)}
      {...props}
    />
  );
}

export default function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputStyles, className)} {...props} />;
}

export { Input };

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputStyles, 'resize-none', className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(inputStyles, 'appearance-none pr-9', className)}
        {...props}
      />
      <svg
        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint pointer-events-none"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
