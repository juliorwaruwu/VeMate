import { useEffect, useState } from 'react';
import { practice, problems, trackPracticeSession } from '@/lib/api';
import {
  Dumbbell,
  X,
  Loader2,
  Sparkles,
  BookOpen,
  Atom,
  FlaskConical,
  Dna,
  Globe,
  ArrowRight,
  RotateCcw,
  PartyPopper,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { Label, Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { useLang } from '@/i18n';
import { cn } from '@/lib/utils';
import { answerMatches } from '@/lib/answerMatch';

const subjectCards = [
  { name: 'Mathematics', icon: BookOpen, descKey: 'practice.mathDesc' },
  { name: 'Physics', icon: Atom, descKey: 'practice.physicsDesc' },
  { name: 'Chemistry', icon: FlaskConical, descKey: 'practice.chemistryDesc' },
  { name: 'Biology', icon: Dna, descKey: 'practice.bioDesc' },
  { name: 'General Knowledge', icon: Globe, descKey: 'practice.generalDesc' },
];

const difficulties = [
  { value: 'easy', key: 'practice.easy' },
  { value: 'medium', key: 'practice.medium' },
  { value: 'hard', key: 'practice.hard' },
  { value: 'advanced', key: 'practice.advanced' },
];

export default function PracticePage() {
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [results, setResults] = useState<Record<number, any>>({});
  const [generating, setGenerating] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'setup' | 'session' | 'done'>('setup');
  const [current, setCurrent] = useState(0);
  const [recommendedTopic, setRecommendedTopic] = useState<string | null>(null);
  const { t } = useLang();

  useEffect(() => {
    problems.getStats().then((res) => {
      const topics = Object.entries(res.data?.topic_counts ?? {});
      if (topics.length > 0) {
        topics.sort((a, b) => b[1] - a[1]);
        setRecommendedTopic(topics[0][0]);
      }
    });
  }, []);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setGenerating(true);
    setError('');
    try {
      const res = await practice.generate({ subject, topic, difficulty, count });
      setQuestions(res.data.questions);
      setAnswers({});
      setResults({});
      setCurrent(0);
      setPhase('session');
    } catch (err: any) {
      setError(err?.message || t('practice.noQuestions'));
    } finally {
      setGenerating(false);
    }
  };

  const currentQuestion = questions[current];

  const handleCheck = () => {
    const given = answers[currentQuestion?.id];
    if (!currentQuestion || !given) return;
    setChecking(true);
    try {
      const isCorrect = answerMatches(given, String(currentQuestion.correct_answer));
      setResults((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          is_correct: isCorrect,
          correct_answer: currentQuestion.correct_answer,
          explanation: currentQuestion.explanation,
        },
      }));
    } finally {
      setChecking(false);
    }
  };

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      trackPracticeSession();
      setPhase('done');
    } else {
      setCurrent((i) => i + 1);
    }
  };

  const backToSetup = () => {
    setPhase('setup');
    setQuestions([]);
    setAnswers({});
    setResults({});
    setCurrent(0);
  };

  const practiceAgain = () => {
    setPhase('setup');
    setQuestions([]);
    setAnswers({});
    setResults({});
    setCurrent(0);
    handleGenerate();
  };

  if (phase === 'session' && currentQuestion) {
    const result = results[currentQuestion.id];
    const answeredCount = Object.keys(results).length;

    return (
      <div className="max-w-3xl mx-auto animate-fade-in">
        <PageHeader
          title={t('practice.sessionTitle')}
          subtitle={
            <>
              {t(`subjects.${subject}`) !== `subjects.${subject}` ? t(`subjects.${subject}`) : subject}
              {topic ? ` · ${topic}` : ''} ·{' '}
              {t(difficulties.find((d) => d.value === difficulty)?.key ?? '') || difficulty}
            </>
          }
          actions={
            <Button variant="ghost" size="sm" onClick={backToSetup}>
              {t('practice.endSession')}
            </Button>
          }
        />

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-ink">
              {t('practice.qOf', { n: current + 1, total: questions.length })}
            </p>
            <p className="text-xs text-faint">{t('practice.answered', { n: answeredCount })}</p>
          </div>
          <div className="h-1.5 bg-soft rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-300"
              style={{ width: `${((current + (result ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <Card key={current} className="animate-fade-up">
          <CardContent className="pt-6 sm:pt-7 pb-6 sm:pb-7">
            <div className="mb-1">
              <span className="inline-flex items-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-300 px-2.5 py-0.5 text-xs font-semibold mb-3">
                {t('common.question')}
              </span>
            </div>
            <p className="text-base sm:text-lg text-ink leading-relaxed font-medium whitespace-pre-wrap break-words">{currentQuestion.question}</p>

            {!result ? (
              <div className="mt-6 space-y-4">
                <Input
                  type="text"
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                  }
                  placeholder={t('practice.typeAnswer')}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
                  className="text-base"
                />
                <Button
                  onClick={handleCheck}
                  disabled={checking || !answers[currentQuestion.id]}
                  className="w-full"
                >
                  {checking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t('solution.checking')}
                    </>
                  ) : (
                    t('practice.check')
                  )}
                </Button>
              </div>
            ) : (
              <div className="mt-6 space-y-4 animate-scale-in">
                <div
                  className={cn(
                    'p-5 rounded-xl border',
                    result.is_correct
                      ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/25'
                      : 'bg-rose-50 border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/25'
                  )}
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    {result.is_correct ? (
                      <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center">
                        <PartyPopper className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center">
                        <X className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                      </div>
                    )}
                    <span
                      className={cn(
                        'font-semibold text-sm',
                        result.is_correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                      )}
                    >
                      {result.is_correct ? t('practice.correct') : t('practice.incorrect')}
                    </span>
                  </div>
                  {!result.is_correct && (
                    <div className="bg-white/60 dark:bg-black/15 rounded-lg px-4 py-3 mt-2 border border-rose-100/60 dark:border-rose-500/15">
                      <p className="text-xs font-semibold text-rose-500 dark:text-rose-400 uppercase tracking-wide mb-1">
                        {t('practice.correctAnswer')}
                      </p>
                      <p className="text-base font-bold text-ink">{result.correct_answer}</p>
                    </div>
                  )}
                  {result.explanation && (
                    <p className="text-sm text-muted mt-3 leading-relaxed">{result.explanation}</p>
                  )}
                </div>

                <Button onClick={handleNext} className="w-full" size="lg">
                  {current + 1 >= questions.length ? t('practice.finish') : t('practice.next')}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (phase === 'done') {
    const total = questions.length;
    const correct = Object.values(results).filter((r: any) => r.is_correct).length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto animate-scale-in">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-primary-600 to-primary-500 px-8 py-10 text-center relative overflow-hidden">
            <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center mx-auto mb-4 animate-fade-up">
              <PartyPopper className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white animate-fade-up d1">{t('practice.results')}</h2>
            <p className="text-primary-100 text-sm mt-1 animate-fade-up d1">
              {t(`subjects.${subject}`) !== `subjects.${subject}` ? t(`subjects.${subject}`) : subject}
              {topic ? ` · ${topic}` : ''}
            </p>
          </div>
          <CardContent className="pt-6 text-center">
            <p className="text-5xl font-extrabold tracking-tight text-ink">
              {correct} / {total}
            </p>
            <span className="inline-flex items-center rounded-full bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-200/70 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/25 px-3 py-1 text-sm font-semibold mt-3">
              {pct}% {t('common.accuracy')}
            </span>

            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto mt-6 text-left">
              <div className="rounded-lg bg-emerald-50 border border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/25 px-4 py-3">
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{t('solution.correct')}</p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{correct}</p>
              </div>
              <div className="rounded-lg bg-rose-50 border border-rose-100 dark:bg-rose-500/10 dark:border-rose-500/25 px-4 py-3">
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{t('solution.incorrect')}</p>
                <p className="text-xl font-bold text-rose-700 dark:text-rose-300">{total - correct}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <Button onClick={practiceAgain} disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('practice.generating')}
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    {t('practice.again')}
                  </>
                )}
              </Button>
              <Button variant="secondary" onClick={backToSetup}>
                {t('practice.done')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title={t('practice.title')} subtitle={t('practice.subtitle')} />

      {recommendedTopic && (
        <Card className="mb-6 border-violet-200/70 dark:border-violet-500/20 bg-gradient-to-r from-violet-50/80 to-primary-50/60 dark:from-violet-500/8 dark:to-primary-500/8 animate-fade-up">
          <CardContent className="pt-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wide">
                {t('practice.recommended')} · {t('practice.recommendedHint')}
              </p>
              <p className="text-base font-semibold text-ink mt-0.5">{recommendedTopic}</p>
              <p className="text-sm text-muted mt-0.5">{t('practice.recommendedDesc')}</p>
            </div>
            <Button
              size="sm"
              className="shrink-0"
              onClick={() => {
                setTopic(recommendedTopic);
                document.getElementById('practice-topic')?.focus();
              }}
            >
              {t('practice.start')}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="animate-fade-up d1">
        <CardContent className="pt-5 sm:pt-6 space-y-6">
          {error && <Alert>{error}</Alert>}

          <div>
            <Label>{t('common.subject')}</Label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {subjectCards.map((s) => {
                const Icon = s.icon;
                const selected = subject === s.name;
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setSubject(s.name)}
                    className={cn(
                      'group flex flex-col items-center gap-2.5 rounded-xl border p-4 text-center transition-all duration-150 active:scale-[0.97]',
                      selected
                        ? 'border-primary-400 bg-primary-50/60 dark:bg-primary-500/10 ring-1 ring-primary-400 dark:ring-primary-500/50 shadow-sm'
                        : 'border-line bg-card hover:border-line-strong hover:bg-soft/50'
                    )}
                  >
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
                        selected
                          ? 'bg-primary-100 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                          : 'bg-soft text-faint group-hover:bg-line group-hover:text-muted'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 w-full">
                      <p className={cn(
                        'text-sm font-semibold leading-tight truncate',
                        selected ? 'text-primary-700 dark:text-primary-300' : 'text-ink'
                      )}>
                        {t(`subjects.${s.name}`) !== `subjects.${s.name}` ? t(`subjects.${s.name}`) : s.name}
                      </p>
                      <p className="text-[11px] text-muted mt-1 leading-snug line-clamp-2">{t(s.descKey)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="practice-topic">{t('practice.topicLabel')}</Label>
            <Input
              id="practice-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t('practice.topicPlaceholder')}
            />
          </div>

          <div>
            <Label>{t('practice.difficultyLabel')}</Label>
            <div className="flex flex-wrap gap-2">
              {difficulties.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDifficulty(d.value)}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.97]',
                    difficulty === d.value
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-soft text-muted hover:bg-line hover:text-ink'
                  )}
                >
                  {t(d.key)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="practice-count">{t('practice.countLabel')}</Label>
            <Input
              id="practice-count"
              type="number"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              min={1}
              max={20}
              className="sm:w-40"
            />
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generating || !topic.trim()}
            className="w-full"
            size="lg"
          >
            {generating ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                {t('practice.generating')}
              </>
            ) : (
              <>
                <Dumbbell className="w-4 h-4" />
                {t('practice.generate')}
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
