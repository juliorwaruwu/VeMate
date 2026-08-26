import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { problems } from '@/lib/api';
import { Plus, BookOpen, Atom, FlaskConical, Sigma, ChevronRight, Dumbbell, BarChart3, Dna, Globe } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { SubjectBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Feedback';
import { useLang, formatDate } from '@/i18n';

interface Stats {
  total_problems: number;
  math_problems: number;
  physics_problems: number;
  chemistry_problems: number;
  biology_problems: number;
  general_problems: number;
  recent_problems: any[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const { t, lang } = useLang();

  useEffect(() => {
    problems.getStats().then((res) => setStats(res.data));
  }, []);

  const greetingKey = () => {
    const h = new Date().getHours();
    if (h < 12) return 'dashboard.morning';
    if (h < 18) return 'dashboard.afternoon';
    return 'dashboard.evening';
  };

  return (
    <div>
      <PageHeader
        title={
          <>
            {t(greetingKey())}, {user?.name} 
          </>
        }
        subtitle={t('dashboard.subtitle')}
      />

      <Link
        to="/solve"
        className="group block bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-xl p-6 mb-6 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 animate-fade-up"
      >
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-white/15 rounded-lg flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold">{t('solve.title')}</h2>
            <p className="text-primary-100 text-sm mt-0.5">{t('solve.subtitle')}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-primary-200 transition-transform duration-200 group-hover:translate-x-1" />
        </div>
      </Link>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {stats ? (
          <>
            <StatCard icon={Sigma} label={t('dashboard.statProblems')} value={stats.total_problems} tone="primary" className="animate-fade-up d1" />
            <StatCard icon={BookOpen} label={t('subjects.Mathematics')} value={stats.math_problems} tone="sky" className="animate-fade-up d2" />
            <StatCard icon={Atom} label={t('subjects.Physics')} value={stats.physics_problems} tone="violet" className="animate-fade-up d3" />
            <StatCard icon={FlaskConical} label={t('subjects.Chemistry')} value={stats.chemistry_problems} tone="success" className="animate-fade-up d4" />
            <StatCard icon={Dna} label={t('subjects.Biology')} value={stats.biology_problems} tone="warning" className="animate-fade-up d5" />
            <StatCard icon={Globe} label={t('subjects.General Knowledge')} value={stats.general_problems} tone="rose" className="animate-fade-up d6" />
          </>
        ) : (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[118px]" />)
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 animate-fade-up d2">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle>{t('dashboard.recent')}</CardTitle>
              <CardDescription>{t('history.subtitle')}</CardDescription>
            </div>
            <Link
              to="/history"
              className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors"
            >
              {t('common.viewAll')}
            </Link>
          </CardHeader>
          <CardContent className="pt-1">
            {!stats ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : stats.recent_problems?.length > 0 ? (
              <div className="divide-y divide-line -mx-2">
                {stats.recent_problems.map((p: any) => (
                  <Link
                    key={p.id}
                    to={`/solution/${p.id}`}
                    className="flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-soft transition-colors group"
                  >
                    <div className="min-w-0 flex-1">
                      <SubjectBadge subject={p.subject} />
                      <p className="text-sm text-ink mt-1.5 line-clamp-1">{p.question}</p>
                    </div>
                    <span className="text-xs text-faint shrink-0 hidden sm:block">
                      {formatDate(p.created_at, lang)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-faint group-hover:text-muted shrink-0 transition-colors" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted py-6 text-center">{t('dashboard.recentEmptyHint')}</p>
            )}
          </CardContent>
        </Card>

        <Card className="animate-fade-up d3">
          <CardHeader>
            <CardTitle>{t('landing.s3t')}</CardTitle>
            <CardDescription>{t('practice.subtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <Link
              to="/practice"
              className="flex items-center gap-3 p-3.5 rounded-lg border border-line bg-violet-50/50 dark:bg-violet-500/5 hover:border-violet-300 dark:hover:border-violet-500/30 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-all active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center shrink-0">
                <Dumbbell className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-sm font-medium text-ink">{t('nav.practice')}</p>
                <p className="text-xs text-muted mt-0.5">{t('practice.choose')}</p>
              </div>
            </Link>
            <Link
              to="/statistics"
              className="flex items-center gap-3 p-3.5 rounded-lg border border-line bg-sky-50/50 dark:bg-sky-500/5 hover:border-sky-300 dark:hover:border-sky-500/30 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-all active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-sm font-medium text-ink">{t('nav.statistics')}</p>
                <p className="text-xs text-muted mt-0.5">{t('stats.subtitle')}</p>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
