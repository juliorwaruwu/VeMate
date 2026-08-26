import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History as HistoryIcon,
  ChevronRight,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button, { buttonStyles } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { SubjectBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Alert, Skeleton } from '@/components/ui/Feedback';
import { useLang, formatDate } from '@/i18n';
import { cn } from '@/lib/utils';
import { problems, type ProblemWithSolution } from '@/lib/api';

interface HistoryCardProps {
  problem: ProblemWithSolution;
  favorited: boolean;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
}

function HistoryCard({ problem: p, favorited, onToggleFavorite, onDelete }: HistoryCardProps) {
  const { t, lang } = useLang();
  return (
    <div
      className={cn(
        'group relative flex flex-col rounded-lg border bg-card p-4 shadow-card transition-all duration-200',
        'hover:-translate-y-0.5 hover:shadow-card-hover',
        favorited
          ? 'border-primary-300 ring-1 ring-primary-200/60 dark:border-primary-500/40 dark:ring-primary-500/20'
          : 'border-line hover:border-primary-200 dark:hover:border-primary-500/30'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <SubjectBadge subject={p.subject} />
          {p.topic && <span className="text-xs text-faint truncate">{p.topic}</span>}
        </div>
        <span className="text-xs text-faint shrink-0 tabular-nums">
          {formatDate(p.created_at, lang, { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>

      <Link to={`/solution/${p.id}`} className="mt-3 flex-1">
        <p className="text-sm font-medium text-ink line-clamp-2 leading-snug transition-colors group-hover:text-primary-700 dark:group-hover:text-primary-300">
          {p.question}
        </p>
      </Link>

      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
        <Link
          to={`/solution/${p.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
        >
          {t('history.viewSolution')}
          <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onToggleFavorite(p.id)}
            aria-label={t('solution.favorite')}
            title={favorited ? t('solution.favorited') : t('solution.favorite')}
            className={cn(
              'w-8 h-8 rounded-md flex items-center justify-center transition-colors',
              favorited
                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                : 'text-faint hover:text-muted hover:bg-soft'
            )}
          >
            <Star className={cn('w-4 h-4', favorited && 'fill-current')} />
          </button>
          <button
            onClick={() => onDelete(p.id)}
            aria-label={t('common.delete')}
            title={t('common.delete')}
            className="w-8 h-8 rounded-md flex items-center justify-center text-faint hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [items, setItems] = useState<ProblemWithSolution[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('any');
  const [error, setError] = useState('');
  const { t } = useLang();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    problems
      .getHistory(page)
      .then((res) => {
        if (cancelled) return;
        setItems((prev) => (page === 1 ? res.data : [...prev, ...res.data]));
        setLastPage(res.last_page);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  useEffect(() => {
    problems
      .getFavorites()
      .then((res) => setFavorites(new Set(res.data.map((p: ProblemWithSolution) => p.id))))
      .catch(() => {});
  }, []);

  const subjects = useMemo(
    () => Array.from(new Set(items.map((p) => p.subject).filter(Boolean))) as string[],
    [items]
  );

  const filtered = useMemo(() => {
    const cutoff =
      timeFilter === '7d'
        ? Date.now() - 7 * 24 * 60 * 60 * 1000
        : timeFilter === '30d'
          ? Date.now() - 30 * 24 * 60 * 60 * 1000
          : 0;
    return items.filter((p) => {
      const matchesSearch =
        !search.trim() ||
        (p.question ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (p.topic ?? '').toLowerCase().includes(search.toLowerCase());
      const matchesSubject = subjectFilter === 'all' || p.subject === subjectFilter;
      const matchesTime = !cutoff || new Date(p.created_at).getTime() >= cutoff;
      return matchesSearch && matchesSubject && matchesTime;
    });
  }, [items, search, subjectFilter, timeFilter]);

  const handleToggleFavorite = async (id: string) => {
    const next = !favorites.has(id);
    setFavorites((prev) => {
      const s = new Set(prev);
      if (next) s.add(id);
      else s.delete(id);
      return s;
    });
    try {
      await problems.toggleFavorite(id);
    } catch {
      setFavorites((prev) => {
        const s = new Set(prev);
        if (next) s.delete(id);
        else s.add(id);
        return s;
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('history.deleteConfirm'))) return;
    try {
      await problems.deleteProblem(id);
      setItems((prev) => prev.filter((p) => p.id !== id));
      setFavorites((prev) => {
        const s = new Set(prev);
        s.delete(id);
        return s;
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to delete');
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="animate-fade-up">
        <PageHeader title={t('history.title')} subtitle={t('history.subtitle')} />
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6 animate-fade-up d1">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint pointer-events-none" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('history.searchPlaceholder')}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full sm:w-40"
            aria-label={t('common.subject')}
          >
            <option value="all">{t('history.allSubjects')}</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {t(`subjects.${s}`) !== `subjects.${s}` ? t(`subjects.${s}`) : s}
              </option>
            ))}
          </Select>
          <Select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="w-full sm:w-36"
            aria-label={t('history.anyTime')}
          >
            <option value="any">{t('history.anyTime')}</option>
            <option value="7d">{t('history.last7Days')}</option>
            <option value="30d">{t('history.last30Days')}</option>
          </Select>
        </div>
      </div>

      {loading && page === 1 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title={t('history.empty')}
          description={t('history.emptyHint')}
          action={
            <Link to="/solve" className={buttonStyles('primary', 'md')}>
              {t('history.emptyCta')}
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title={t('history.noMatch')} description={t('history.noMatchHint')} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p, i) => (
              <div key={p.id} className={cn('animate-fade-up', i < 6 && `d${(i % 6) + 1}`)}>
                <HistoryCard
                  problem={p}
                  favorited={favorites.has(p.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={handleDelete}
                />
              </div>
            ))}
          </div>

          {page < lastPage && (
            <div className="flex justify-center mt-8">
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => p + 1)} disabled={loading}>
                {loading ? t('common.loading') : t('history.loadMore')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
