import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { problems, checkAnswer, followUp } from '@/lib/api';
import {
  Star,
  ArrowLeft,
  Check,
  X,
  MessageSquare,
  Lightbulb,
  Target,
  ListOrdered,
  Send,
  Dumbbell,
  PlusCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { SubjectBadge, Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import Button, { buttonStyles } from '@/components/ui/Button';
import MathText from '@/components/ui/MathText';
import { Skeleton } from '@/components/ui/Feedback';
import { useLang } from '@/i18n';

interface SolutionData {
  id: string;
  subject: string;
  topic: string;
  question: string;
  source_type: string;
  solution: {
    answer: string;
    explanation: string;
    steps: { step: number; description: string; math: string }[];
    formula: string;
    explanation_level?: string | null;
  };
}

const levelKeyMap: Record<string, string> = {
  simple: 'solution.levelSimple',
  standard: 'solution.levelStandard',
  detailed: 'solution.levelDetailed',
  exam: 'solution.levelExam',
};

export default function SolutionPage() {
  const { id } = useParams();
  const [problem, setProblem] = useState<SolutionData | null>(null);
  const [favorited, setFavorited] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [checkResult, setCheckResult] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [followUpText, setFollowUpText] = useState('');
  const [followUpAnswer, setFollowUpAnswer] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const { t } = useLang();

  useEffect(() => {
    if (id) {
      problems.getOne(id).then((res) => {
        setProblem(res.data.problem as SolutionData);
      });
      problems.isFavorited(id).then(setFavorited);
    }
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!id) return;
    try {
      const res = await problems.toggleFavorite(id);
      setFavorited(res.data.favorited);
    } catch {}
  };

  const handleCheckAnswer = async () => {
    if (!problem || !userAnswer.trim()) return;
    setChecking(true);
    try {
      const res = await checkAnswer({ problem_id: problem.id, answer: userAnswer });
      setCheckResult(res.data);
    } catch {
    } finally {
      setChecking(false);
    }
  };

  const handleFollowUp = async () => {
    if (!problem || !followUpText.trim()) return;
    setFollowUpLoading(true);
    setFollowUpAnswer('');
    try {
      const res = await followUp({ problem_id: problem.id, follow_up: followUpText });
      setFollowUpAnswer(res.data.answer);
      setFollowUpText('');
    } catch {
      setFollowUpAnswer('Failed to get response. Please try again.');
    } finally {
      setFollowUpLoading(false);
    }
  };

  if (!problem) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const solution = problem.solution;

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.back')}
        </Link>
        <button
          onClick={handleToggleFavorite}
          className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg border transition-all active:scale-[0.97] ${
            favorited
              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30'
              : 'bg-card text-muted border-line hover:bg-soft hover:text-ink'
          }`}
        >
          <Star className={`w-4 h-4 ${favorited ? 'fill-amber-400 text-amber-400' : ''}`} />
          {favorited ? t('solution.favorited') : t('solution.favorite')}
        </button>
      </div>

      <Card className="mb-5 animate-fade-up">
        <CardContent className="pt-5 sm:pt-6">
          <p className="text-xs font-semibold text-faint uppercase tracking-wide mb-2">{t('solution.problem')}</p>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <SubjectBadge subject={problem.subject} />
            {problem.topic && <Badge tone="gray">{problem.topic}</Badge>}
            <Badge tone="violet">{problem.source_type}</Badge>
            {problem.solution?.explanation_level && (
              <Badge tone="sky">
                {t(levelKeyMap[problem.solution.explanation_level] ?? '') ||
                  problem.solution.explanation_level}
              </Badge>
            )}
          </div>
          <p className="text-ink whitespace-pre-wrap break-words leading-relaxed">{problem.question}</p>
        </CardContent>
      </Card>

      {solution && (
        <>
          {solution.explanation && (
            <div className="bg-violet-50/70 dark:bg-violet-500/8 border border-violet-100 dark:border-violet-500/20 rounded-xl p-5 mb-5 animate-fade-up d1">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300 mb-1.5">
                <MessageSquare className="w-4 h-4" />
                {t('solution.understanding')}
              </h3>
              <p className="text-violet-900/90 dark:text-violet-200/90 text-sm leading-relaxed">{solution.explanation}</p>
            </div>
          )}

          {/* Formula — only when present and relevant */}
          {solution.formula && (
            <div className="bg-primary-50/70 dark:bg-primary-500/8 border border-primary-100 dark:border-primary-500/20 rounded-xl p-5 mb-5 animate-fade-up d1">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-primary-700 dark:text-primary-300 mb-2">
                <Lightbulb className="w-4 h-4" />
                {t('solution.formula')}
              </h3>
              <div className="text-primary-900 dark:text-primary-100 text-sm leading-relaxed overflow-x-auto py-1">
                <MathText tex={solution.formula} display />
              </div>
            </div>
          )}

          {/* Steps — adaptive rendering */}
          {solution.steps && solution.steps.length > 0 && (() => {
            const hasMath = solution.steps.some(s => s.math && s.math.trim());
            return hasMath ? (
              /* Math steps: numbered badges + math blocks */
              <Card className="mb-5 animate-fade-up d2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ListOrdered className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                    {t('solution.steps')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {solution.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-3.5">
                        <div className="w-7 h-7 bg-primary-50 text-primary-700 ring-1 ring-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/25 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
                          {step.step}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink">{step.description}</p>
                          {step.math && (
                            <div className="mt-2.5 text-ink bg-soft/80 border border-line/60 px-4 py-3 rounded-lg overflow-x-auto">
                              <MathText tex={step.math} display />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              /* Knowledge steps: clean numbered list, no math blocks */
              <Card className="mb-5 animate-fade-up d2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ListOrdered className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                    {t('solution.steps')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {solution.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-3">
                        <div className="w-7 h-7 bg-primary-50 text-primary-700 ring-1 ring-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/25 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
                          {step.step}
                        </div>
                        <p className="text-sm text-ink leading-relaxed flex-1">{step.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* Final Answer — adaptive: gradient box for math, clean card for knowledge */}
          {(() => {
            const isMathSubject = solution.formula || (solution.steps && solution.steps.some(s => s.math && s.math.trim()));
            // Break long answers into readable lines at natural punctuation
            const formatAnswer = (text: string): string => {
              if (!text) return text;
              let s = text.trim();
              // Normalize multiple spaces
              s = s.replace(/ {2,}/g, ' ');
              // Break after semicolons
              s = s.replace(/;\s*/g, ';\n');
              // Break after period followed by space+letter (sentence boundary)
              s = s.replace(/\.\s+(?=[A-Z\u00C0-\u024F(])/g, '.\n');
              // Break after colon followed by space
              s = s.replace(/:\s+(?=\S)/g, ':\n');
              // Break before opening parenthesis if preceded by text (e.g., "Name (details)")
              s = s.replace(/(\S)\s*\(\s*/g, '$1\n(');
              // Clean up double newlines
              s = s.replace(/\n{2,}/g, '\n');
              return s;
            };
            return isMathSubject ? (
              <div className="bg-gradient-to-br from-primary-600 to-primary-500 border border-primary-500/50 rounded-2xl p-5 sm:p-6 mb-5 shadow-card animate-fade-up d2">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-primary-100" style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}>
                    {t('solution.finalAnswer')}
                  </h3>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 sm:px-5 py-4 border border-white/10">
                  <div
                    className="text-white text-lg sm:text-xl font-bold leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] [&_.katex]:text-white [&_.katex]:text-lg sm:[&_.katex]:text-xl"
                    style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}
                  >
                    <MathText tex={solution.answer} display />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-card border border-line rounded-2xl p-5 sm:p-6 mb-5 shadow-card animate-fade-up d2">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300" style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}>
                    {t('solution.finalAnswer')}
                  </h3>
                </div>
                <div className="bg-soft/60 rounded-xl px-4 sm:px-5 py-4 border border-line/50">
                  <p
                    className="text-ink text-base sm:text-lg font-medium leading-loose whitespace-pre-line break-words"
                    style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}
                  >
                    {formatAnswer(solution.answer)}
                  </p>
                </div>
              </div>
            );
          })()}
        </>
      )}

      <Card className="mb-5 animate-fade-up d3">
        <CardHeader>
          <CardTitle>{t('solution.checkTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder={t('solution.checkPlaceholder')}
            />
            <Button onClick={handleCheckAnswer} disabled={checking || !userAnswer.trim()} className="sm:w-auto shrink-0">
              {checking ? t('solution.checking') : t('solution.checkBtn')}
            </Button>
          </div>

          {checkResult && (
            <div
              className={`mt-4 p-4 rounded-lg border animate-scale-in ${
                checkResult.user_answer?.is_correct
                  ? 'bg-emerald-50 border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/25'
                  : 'bg-rose-50 border-rose-100 dark:bg-rose-500/10 dark:border-rose-500/25'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                {checkResult.user_answer?.is_correct ? (
                  <Check className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <X className="w-4.5 h-4.5 text-rose-600 dark:text-rose-400" />
                )}
                <span
                  className={`font-semibold text-sm ${
                    checkResult.user_answer?.is_correct
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {checkResult.user_answer?.is_correct ? t('solution.correct') : t('solution.incorrect')}
                </span>
              </div>
              {checkResult.user_answer?.feedback && (
                <p className="text-sm text-ink leading-relaxed">{checkResult.user_answer.feedback}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-5 animate-fade-up d3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
            {t('solution.askTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              type="text"
              value={followUpText}
              onChange={(e) => setFollowUpText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleFollowUp(); }}
              placeholder={t('solution.askPlaceholder')}
              disabled={followUpLoading}
            />
            <Button
              variant="secondary"
              className="sm:w-auto shrink-0"
              onClick={handleFollowUp}
              disabled={followUpLoading || !followUpText.trim()}
            >
              {followUpLoading ? (
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {t('solution.askBtn')}
            </Button>
          </div>

          {followUpAnswer && (
            <div className="mt-4 p-4 rounded-lg border bg-violet-50/70 dark:bg-violet-500/8 border-violet-100 dark:border-violet-500/20 animate-scale-in">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">{t('solution.askTitle')}</span>
              </div>
              <p className="text-sm text-violet-900/90 dark:text-violet-200/90 leading-relaxed whitespace-pre-line break-words">{followUpAnswer}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3 animate-fade-up d4">
        <Link to="/practice" className={buttonStyles('secondary', 'md', 'flex-1')}>
          <Dumbbell className="w-4 h-4" />
          {t('solution.practiceSimilar')}
        </Link>
        <Link to="/solve" className={buttonStyles('secondary', 'md', 'flex-1')}>
          <PlusCircle className="w-4 h-4" />
          {t('solution.tryAnother')}
        </Link>
      </div>
    </div>
  );
}
