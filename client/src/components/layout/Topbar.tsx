import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Menu, Plus, Sun, Moon, CheckCircle2, Dumbbell, Flame, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLang } from '@/i18n';
import { Brand } from './Sidebar';
import { cn } from '@/lib/utils';

interface TopbarProps {
  onMenuClick: () => void;
}

interface AppNotification {
  id: string;
  type: 'solved' | 'practice' | 'streak' | 'favorite';
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

function useNotifications(): AppNotification[] {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!user) return;

    const stored = localStorage.getItem(`vemate-notif-${user.id}`);
    const existing: AppNotification[] = stored ? JSON.parse(stored) : [];

    // Generate notifications from localStorage activity data
    const problemsSolved = parseInt(localStorage.getItem(`vemate-problems-solved-${user.id}`) ?? '0');
    const practiceDone = parseInt(localStorage.getItem(`vemate-practice-done-${user.id}`) ?? '0');
    const streak = parseInt(localStorage.getItem(`vemate-streak-${user.id}`) ?? '0');

    const fresh: AppNotification[] = [];

    if (problemsSolved > 0) {
      fresh.push({
        id: 'solved-count',
        type: 'solved',
        title: `${problemsSolved} problem${problemsSolved > 1 ? 's' : ''} solved`,
        detail: 'Keep up the great work!',
        time: 'recently',
        read: existing.some((n) => n.id === 'solved-count'),
      });
    }
    if (practiceDone > 0) {
      fresh.push({
        id: 'practice-count',
        type: 'practice',
        title: `${practiceDone} practice session${practiceDone > 1 ? 's' : ''} completed`,
        detail: 'Your skills are improving.',
        time: 'recently',
        read: existing.some((n) => n.id === 'practice-count'),
      });
    }
    if (streak >= 3) {
      fresh.push({
        id: 'streak-count',
        type: 'streak',
        title: `${streak}-day streak!`,
        detail: "You're on fire — don't break the chain!",
        time: 'today',
        read: existing.some((n) => n.id === 'streak-count'),
      });
    }

    // Always show at least one welcome notification
    if (fresh.length === 0) {
      fresh.push({
        id: 'welcome',
        type: 'solved',
        title: 'Welcome to VeMate!',
        detail: 'Start by solving a problem or trying practice mode.',
        time: 'just now',
        read: false,
      });
    }

    setNotifications(fresh);
    localStorage.setItem(`vemate-notif-${user.id}`, JSON.stringify(fresh));
  }, [user]);

  return notifications;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { lang, setLang, t } = useLang();
  const notifications = useNotifications();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const notifIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'solved': return <CheckCircle2 className="w-4 h-4 text-primary-500" />;
      case 'practice': return <Dumbbell className="w-4 h-4 text-violet-500" />;
      case 'streak': return <Flame className="w-4 h-4 text-amber-500" />;
      case 'favorite': return <Bell className="w-4 h-4 text-sky-500" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-card/85 backdrop-blur border-b border-line">
      <div className="h-full flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 -ml-2 rounded-lg text-muted hover:text-ink hover:bg-soft transition-colors"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="lg:hidden">
            <Brand compact />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notification bell */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setOpen((v) => !v)}
              className="relative h-9 w-9 rounded-lg border border-line text-muted hover:text-ink hover:bg-soft transition-colors flex items-center justify-center"
              aria-label={t('common.notifications')}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-card">
                  {unreadCount}
                </span>
              )}
            </button>

            {open && (
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-card border border-line rounded-xl shadow-card-hover overflow-hidden animate-fade-in z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-line">
                  <h3 className="text-sm font-semibold text-ink">{t('common.notifications')}</h3>
                  <button onClick={() => setOpen(false)} className="text-faint hover:text-muted transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-muted text-center py-8">No notifications yet</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={cn(
                          'flex items-start gap-3 px-4 py-3 border-b border-line/50 last:border-0 transition-colors hover:bg-soft/50',
                          !n.read && 'bg-primary-50/40 dark:bg-primary-500/5'
                        )}
                      >
                        <div className="w-8 h-8 rounded-lg bg-soft flex items-center justify-center shrink-0 mt-0.5">
                          {notifIcon(n.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{n.title}</p>
                          <p className="text-xs text-muted mt-0.5 truncate">{n.detail}</p>
                          <p className="text-[11px] text-faint mt-1">{n.time}</p>
                        </div>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-2" />
                        )}
                      </div>
                    ))
                  )}
                </div>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="block text-center text-sm font-medium text-primary-600 dark:text-primary-400 py-3 border-t border-line hover:bg-soft/50 transition-colors"
                >
                  {t('common.viewAll')}
                </Link>
              </div>
            )}
          </div>

          <button
            onClick={() => setLang(lang === 'en' ? 'id' : 'en')}
            className="h-9 px-2.5 rounded-lg border border-line text-xs font-semibold text-muted hover:text-ink hover:bg-soft transition-colors"
            title={lang === 'en' ? 'Bahasa Indonesia' : 'English'}
          >
            {lang === 'en' ? 'EN' : 'ID'}
          </button>
          <button
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="h-9 w-9 rounded-lg border border-line text-muted hover:text-ink hover:bg-soft transition-colors flex items-center justify-center"
            aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link
            to="/solve"
            className={cn(
              'hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-primary-600 text-white text-sm font-medium shadow-sm',
              'hover:bg-primary-700 active:bg-primary-800 active:scale-[0.98] transition-all'
            )}
          >
            <Plus className="w-4 h-4" />
            {t('dashboard.quickSolve')}
          </Link>
          <Link
            to="/settings"
            className="w-9 h-9 rounded-full overflow-hidden bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300 flex items-center justify-center text-sm font-semibold select-none hover:ring-2 hover:ring-primary-300 dark:hover:ring-primary-600 transition-shadow"
            title={user?.name}
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              (user?.name ?? 'U').charAt(0).toUpperCase()
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
