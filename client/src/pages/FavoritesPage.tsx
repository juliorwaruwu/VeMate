import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { problems } from '@/lib/api';
import { Star, ChevronRight } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { buttonStyles } from '@/components/ui/Button';
import { SubjectBadge, Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useLang } from '@/i18n';

export default function FavoritesPage() {
  const [items, setItems] = useState<any[]>([]);
  const { t } = useLang();

  useEffect(() => {
    problems.getFavorites().then((res) => {
      setItems(res.data);
    });
  }, []);

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title={t('favorites.title')} subtitle={t('favorites.subtitle')} />

      {items.length === 0 ? (
        <EmptyState
          icon={Star}
          title={t('favorites.empty')}
          description={t('favorites.emptyHint')}
          action={
            <Link to="/solve" className={buttonStyles('primary', 'md')}>
              {t('dashboard.recentCta')}
            </Link>
          }
        />
      ) : (
        <Card className="divide-y divide-line overflow-hidden animate-fade-up">
          {items.map((p) => (
            <Link
              key={p.id}
              to={`/solution/${p.id}`}
              className="flex items-center gap-3 px-5 py-4 hover:bg-soft transition-colors group"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 fill-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <SubjectBadge subject={p.subject} />
                  {p.topic && <Badge tone="gray">{p.topic}</Badge>}
                </div>
                <p className="text-sm text-ink mt-1.5 line-clamp-1">{p.question}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-faint group-hover:text-muted shrink-0 transition-colors" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
