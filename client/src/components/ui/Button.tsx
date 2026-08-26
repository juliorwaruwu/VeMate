import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-primary-600 text-white shadow-sm hover:bg-primary-700 active:bg-primary-800 active:scale-[0.98] focus-visible:ring-primary-500/25 transition-all duration-150',
  secondary:
    'bg-card text-ink border border-line shadow-xs hover:bg-soft hover:border-line-strong focus-visible:ring-slate-400/20 active:scale-[0.98] transition-all duration-150',
  ghost:
    'text-muted hover:bg-soft hover:text-ink focus-visible:ring-slate-400/20 active:scale-[0.98] transition-all duration-150',
  danger:
    'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-500/25 active:scale-[0.98] transition-all duration-150',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export function buttonStyles(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center font-medium transition-colors duration-150 select-none',
    'focus-visible:outline-none focus-visible:ring-4',
    'disabled:opacity-50 disabled:pointer-events-none',
    variantClasses[variant],
    sizeClasses[size],
    className
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export default function Button({ variant, size, className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles(variant, size, className)} {...props} />;
}
