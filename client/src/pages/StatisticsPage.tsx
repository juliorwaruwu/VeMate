import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Sigma,
  BookOpen,
  CheckCircle2,
  Flame,
  Sparkles,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import Button from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Feedback';
import { useLang } from '@/i18n';
import { problems, type Stats } from '@/lib/api';

const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: '#6366f1',
  Physics: '#8b5cf6',
  Chemistry: '#10b981',
  Biology: '#f59e0b',
  'General Knowledge': '#0ea5e9',
};

const FALLBACK_COLORS = ['#0ea5e9', '#f59e0b', '#ec4899'];

function subjectColor(name: string, index: number) {
  return SUBJECT_COLORS[name] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function LineChart({ data }: { data: { date: string; count: number }[] }) {
  const w = 640;
  const h = 240;
  const padL = 30;
  const padR = 12;
  const padT = 16;
  const padB = 30;

  const max = Math.max(4, ...data.map((d) => d.count));
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  const points = data.map((d, i) => ({
    x: padL + i * stepX,
    y: padT + innerH - (d.count / max) * innerH,
    ...d,
  }));

  let path = '';
  points.forEach((p, i) => {
    if (i === 0) {
      path += `M ${p.x} ${p.y}`;
    } else {
      const prev = points[i - 1];
      const mx = (prev.x + p.x) / 2;
      path += ` C ${mx} ${prev.y}, ${mx} ${p.y}, ${p.x} ${p.y}`;
    }
  });
  const area =
    points.length > 1
      ? `${path} L ${points[points.length - 1].x} ${padT + innerH} L ${points[0].x} ${padT + innerH} Z`
      : '';

  const gridLines = [0.25, 0.5, 0.75, 1].map((f) => ({
    y: padT + innerH - f * innerH,
    value: Math.round(f * max),
  }));

  const labelEvery = Math.ceil(data.length / 6);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto text-primary-500" role="img">
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {gridLines.map((g, i) => (
        <g key={i}>
          <line x1={padL} x2={w - padR} y1={g.y} y2={g.y} className="stroke-line" strokeWidth="1" strokeDasharray="3 4" />
          <text x={padL - 8} y={g.y + 3} textAnchor="end" className="fill-faint" fontSize="9">
            {g.value}
          </text>
        </g>
      ))}

      {points.map((p, i) =>
        i % labelEvery === 0 || i === points.length - 1 ? (
          <text key={i} x={p.x} y={h - 8} textAnchor="middle" className="fill-faint" fontSize="9">
            {p.date.slice(5).replace('-', '/')}
          </text>
        ) : null
      )}

      {area && <path d={area} fill="url(#areaFill)" />}
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />

      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 3.5 : 2} fill="currentColor" />
      ))}
    </svg>
  );
}

function Donut({ segments }: { segments: { name: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0">
        <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
          <circle cx="70" cy="70" r={r} fill="none" className="stroke-soft" strokeWidth="15" />
          {segments.map((seg, i) => {
            const frac = total > 0 ? seg.value / total : 0;
            const dash = frac * c;
            const el = (
              <circle
                key={i}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="15"
                strokeDasharray={`${Math.max(dash - 2, 0)} ${c - Math.max(dash - 2, 0)}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-ink">{total}</span>
          <span className="text-[11px] text-faint">Active</span>
        </div>
      </div>
      <ul className="space-y-2.5 min-w-0">
        {segments.map((seg) => (
          <li key={seg.name} className="flex items-center gap-2.5 text-sm">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
            <span className="text-muted truncate">{seg.name}</span>
            <span className="ml-auto font-semibold text-ink tabular-nums pl-3">
              {total > 0 ? Math.round((seg.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function StatisticsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const { t } = useLang();

  useEffect(() => {
    problems.getStats().then((res) => setStats(res.data));
  }, []);

  const subjects = useMemo(
    () => (stats ? Object.entries(stats.subject_counts).sort((a, b) => b[1] - a[1]) : []),
    [stats]
  );
  const topics = useMemo(
    () => (stats ? Object.entries(stats.topic_counts).sort((a, b) => b[1] - a[1]) : []),
    [stats]
  );

  if (!stats) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[118px]" />
          ))}
        </div>
        <div className="grid xl:grid-cols-3 gap-6">
          <Skeleton className="h-72 xl:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (stats.total_problems === 0) {
    return (
      <div className="max-w-6xl mx-auto">
        <PageHeader title={t('stats.title')} subtitle={t('stats.subtitle')} />
        <EmptyState icon={BarChart3} title={t('stats.noData')} description={t('stats.noDataHint')} />
      </div>
    );
  }

  const subjectName = (s: string) => (t(`subjects.${s}`) !== `subjects.${s}` ? t(`subjects.${s}`) : s);
  const trendSub =
    stats.week_delta_percent != null && stats.week_delta_percent !== 0
      ? stats.week_delta_percent > 0
        ? t('stats.thisWeekUp', { n: stats.week_delta_percent })
        : t('stats.thisWeekDown', { n: Math.abs(stats.week_delta_percent) })
      : undefined;

  const donutSegments = subjects.map(([name, value], i) => ({
    name: subjectName(name),
    value,
    color: subjectColor(name, i),
  }));

  const strong = stats.top_subject ? subjectName(stats.top_subject) : null;
  const weakEntry = [...subjects].reverse().find(([name]) => name !== stats.top_subject);
  const weak = weakEntry ? subjectName(weakEntry[0]) : null;
  const insightTarget = weak ?? strong ?? '';

  const barColors = ['#6366f1', '#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b'];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="animate-fade-up">
        <PageHeader title={t('stats.title')} subtitle={t('stats.subtitle')} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={Sigma}
          label={t('stats.totalProblems')}
          value={stats.total_problems.toLocaleString()}
          sub={trendSub}
          tone="primary"
          className="animate-fade-up"
        />
        <StatCard
          icon={CheckCircle2}
          label={t('stats.correctAnswers')}
          value={stats.accuracy_percent != null ? `${stats.accuracy_percent}%` : '—'}
          sub={stats.answered_count > 0 ? t('stats.answeredCount', { n: stats.answered_count }) : undefined}
          tone="success"
          className="animate-fade-up d1"
        />
        <StatCard
          icon={Flame}
          label={t('stats.practiceStreak')}
          value={
            <>
              {stats.streak_days}
              <span className="ml-1.5 text-sm font-medium text-faint">{t('stats.days')}</span>
            </>
          }
          tone="warning"
          className="animate-fade-up d2"
        />
        <StatCard
          icon={BookOpen}
          label={t('stats.topSubject')}
          value={<span className="text-2xl">{strong ?? '—'}</span>}
          sub={strong ? t('stats.problemsPracticed', { n: stats.top_subject_count }) : undefined}
          tone="violet"
          className="animate-fade-up d3"
        />
      </div>

      <div className="grid xl:grid-cols-3 gap-6 mb-6">
        <Card className="xl:col-span-2 animate-fade-up d2">
          <CardHeader>
            <CardTitle>{t('stats.overTime')}</CardTitle>
            <CardDescription>{t('stats.overTimeDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <LineChart data={stats.daily_series} />
          </CardContent>
        </Card>

        <Card className="animate-fade-up d3">
          <CardHeader>
            <CardTitle>{t('stats.distribution')}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Donut segments={donutSegments} />
          </CardContent>
        </Card>
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 animate-fade-up d3">
          <CardHeader>
            <CardTitle>{t('stats.topicPerformance')}</CardTitle>
            <CardDescription>{t('stats.topicPerformanceDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            {topics.slice(0, 5).map(([topic, count], i) => {
              const pct = Math.round((count / stats.total_problems) * 100);
              return (
                <div key={topic}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-ink truncate">{topic}</span>
                    <span className="text-sm font-semibold text-ink tabular-nums">{pct}%</span>
                  </div>
                  <div className="bg-soft rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: barColors[i % barColors.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="rounded-xl border border-violet-200 bg-violet-50/60 dark:border-violet-500/25 dark:bg-violet-500/[0.06] p-5 flex flex-col animate-fade-up d4">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span className="text-[11px] font-bold tracking-widest text-violet-700 dark:text-violet-300 uppercase">
              {t('stats.insightEyebrow')}
            </span>
          </div>
          <p className="text-base font-semibold text-ink leading-snug">
            {weak && strong
              ? t('stats.insightTitle', { strong, weak })
              : t('stats.insightSingle', { strong: strong ?? '' })}
          </p>
          <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
            {weak
              ? t('stats.insightSupport', { weak })
              : t('stats.insightSingleSupport')}
          </p>
          {insightTarget && (
            <Link to="/practice" className="mt-4">
              <Button size="sm" className="w-full">
                <Sparkles className="w-3.5 h-3.5" />
                {t('stats.insightCta', { topic: insightTarget })}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
