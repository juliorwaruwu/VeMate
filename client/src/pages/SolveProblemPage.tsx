import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { problems } from '@/lib/api';
import {
  Upload,
  Type,
  Send,
  Loader2,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
  History,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { Label, Textarea } from '@/components/ui/Input';
import Button, { buttonStyles } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { useLang } from '@/i18n';
import { cn } from '@/lib/utils';

const levels = [
  { value: 'simple', labelKey: 'solve.levelSimple', descKey: 'solve.levelSimpleDesc' },
  { value: 'standard', labelKey: 'solve.levelStandard', descKey: 'solve.levelStandardDesc' },
  { value: 'detailed', labelKey: 'solve.levelDetailed', descKey: 'solve.levelDetailedDesc' },
  { value: 'exam', labelKey: 'solve.levelExam', descKey: 'solve.levelExamDesc' },
];

export default function SolveProblemPage() {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [question, setQuestion] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [explanationLevel, setExplanationLevel] = useState('standard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t } = useLang();

  const acceptFile = (file: File | undefined | null) => {
    if (!file) return;
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    acceptFile(e.target.files?.[0]);
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'text') {
        const res = await problems.solveText({ question, explanation_level: explanationLevel });
        navigate(`/solution/${res.data.problem.id}`);
      } else {
        if (!image) {
          setError(t('solve.errImage'));
          setLoading(false);
          return;
        }
        const res = await problems.solveImage(image, explanationLevel);
        if (res.data.problems?.length > 0) {
          navigate(`/solution/${res.data.problems[0].id}`);
        }
      }
    } catch (err: any) {
      setError(err?.message || t('solve.errFailed'));
    } finally {
      setLoading(false);
    }
  };

  const canSubmit =
    !loading && ((mode === 'text' && question.trim()) || (mode === 'image' && image));

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader
        title={t('solve.title')}
        subtitle={t('solve.subtitle')}
        actions={
          <Link to="/history" className={buttonStyles('secondary', 'sm')}>
            <History className="w-4 h-4" />
            {t('nav.history')}
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="animate-fade-up">
        <Card>
          <CardContent className="pt-5 sm:pt-6 space-y-6">
            {error && <Alert>{error}</Alert>}

            <div>
              <Label>{t('solve.questionLabel')}</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-4 text-left transition-all duration-150 active:scale-[0.98]',
                    mode === 'text'
                      ? 'border-primary-400 bg-primary-50/50 dark:bg-primary-500/10 ring-1 ring-primary-400 dark:ring-primary-500/50'
                      : 'border-line bg-card hover:border-line-strong'
                  )}
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                      mode === 'text'
                        ? 'bg-primary-100 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                        : 'bg-soft text-faint'
                    )}
                  >
                    <Type className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{t('solve.tabText')}</p>
                    <p className="text-xs text-muted mt-0.5">{t('solve.methodTypedDesc')}</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('image')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-4 text-left transition-all duration-150 active:scale-[0.98]',
                    mode === 'image'
                      ? 'border-primary-400 bg-primary-50/50 dark:bg-primary-500/10 ring-1 ring-primary-400 dark:ring-primary-500/50'
                      : 'border-line bg-card hover:border-line-strong'
                  )}
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                      mode === 'image'
                        ? 'bg-primary-100 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                        : 'bg-soft text-faint'
                    )}
                  >
                    <ImageIcon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{t('solve.tabImage')}</p>
                    <p className="text-xs text-muted mt-0.5">{t('solve.methodScanDesc')}</p>
                  </div>
                </button>
              </div>
            </div>

            {mode === 'text' ? (
              <div>
                <Label htmlFor="question">{t('solve.questionLabel')}</Label>
                <Textarea
                  id="question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                  rows={6}
                  placeholder={t('solve.questionPlaceholder')}
                />
              </div>
            ) : (
              <div>
                <Label>{t('solve.dropTitle')}</Label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                {imagePreview ? (
                  <div className="border border-line rounded-xl p-3 animate-scale-in">
                    <img
                      src={imagePreview}
                      alt="Uploaded problem preview"
                      className="max-h-56 w-auto mx-auto rounded-lg"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 px-1">
                      <span className="flex items-center gap-2 text-sm text-muted min-w-0">
                        <ImageIcon className="w-4 h-4 text-faint shrink-0" />
                        <span className="truncate">{image?.name}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="sm" onClick={removeImage}>
                          <Trash2 className="w-3.5 h-3.5" />
                          {t('solve.remove')}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                          <RefreshCw className="w-3.5 h-3.5" />
                          {t('solve.replace')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      acceptFile(e.dataTransfer.files?.[0]);
                    }}
                    className="border-2 border-dashed border-line rounded-xl p-8 text-center hover:border-primary-300 dark:hover:border-primary-500/50 hover:bg-primary-50/40 dark:hover:bg-primary-500/5 transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 bg-primary-50 text-primary-500 dark:bg-primary-500/10 dark:text-primary-400 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-ink">{t('solve.dropTitle')}</p>
                    <p className="text-xs text-faint mt-1">{t('solve.dropHint')}</p>
                    <span className={cn(buttonStyles('secondary', 'sm'), 'mt-4')}>{t('solve.tabImage')}</span>
                  </div>
                )}
              </div>
            )}

            <div>
              <Label>{t('solve.levelLabel')}</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {levels.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => setExplanationLevel(level.value)}
                    title={t(level.descKey)}
                    className={cn(
                      'px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.97]',
                      explanationLevel === level.value
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'bg-soft text-muted hover:bg-line hover:text-ink'
                    )}
                  >
                    {t(level.labelKey)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-faint">
                {t(levels.find((l) => l.value === explanationLevel)?.descKey ?? '')}
              </p>
            </div>

            <Button type="submit" size="lg" disabled={!canSubmit} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  {t('solve.solving')}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {t('solve.submit')}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </form>

      {loading && (
        <Card className="mt-5 border-primary-200/80 dark:border-primary-500/25 animate-fade-up">
          <CardContent className="pt-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center shrink-0">
              <Loader2 className="w-5 h-5 text-primary-600 dark:text-primary-400 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">{t('solve.processingTitle')}</p>
              <p className="text-sm text-muted mt-0.5">{t('solve.processingSub')}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
