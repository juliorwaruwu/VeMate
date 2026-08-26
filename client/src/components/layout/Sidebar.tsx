import { Link, useLocation } from 'react-router-dom';
import { Home, PlusCircle, History, Star, Dumbbell, BarChart3, Settings, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/i18n';
import { cn } from '@/lib/utils';

export const navItems = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: Home },
  { to: '/solve', labelKey: 'nav.solve', icon: PlusCircle },
  { to: '/history', labelKey: 'nav.history', icon: History },
  { to: '/favorites', labelKey: 'nav.favorites', icon: Star },
  { to: '/practice', labelKey: 'nav.practice', icon: Dumbbell },
  { to: '/statistics', labelKey: 'nav.statistics', icon: BarChart3 },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
];

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5">
      <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-sm shrink-0">
        <span className="text-white font-bold text-sm">V</span>
      </div>
      {!compact && <span className="text-lg font-bold tracking-tight text-ink">VeMate</span>}
    </Link>
  );
}

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const location = useLocation();

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="h-16 flex items-center px-5 border-b border-line shrink-0">
        <Brand />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={cn(
                'relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.98]',
                active
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-300'
                  : 'text-muted hover:text-ink hover:bg-soft'
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-primary-600 dark:bg-primary-400" />
              )}
              <Icon
                className={cn(
                  'w-[18px] h-[18px] shrink-0',
                  active ? 'text-primary-600 dark:text-primary-400' : 'text-faint'
                )}
              />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-line shrink-0">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300 flex items-center justify-center text-sm font-semibold shrink-0">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              (user?.name ?? 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink truncate">{user?.name}</p>
            <p className="text-xs text-faint truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-1 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {t('nav.logout')}
        </button>
      </div>
    </div>
  );
}
