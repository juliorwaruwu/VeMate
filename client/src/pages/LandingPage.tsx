import { Link } from 'react-router-dom';
import {
  Calculator,
  Camera,
  BookOpen,
  PenLine,
  Dumbbell,
  BarChart3,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';
import Background3D from '@/components/ui/Background3D';
import SubjectIcon from '@/components/ui/SubjectIcon';
import { useTheme } from '@/contexts/ThemeContext';
import { useLang } from '@/i18n';

export default function LandingPage() {
  const { t } = useLang();
  const { resolvedTheme, setTheme } = useTheme();

  const features = [
    { icon: Calculator, titleKey: 'landing.f1t', descKey: 'landing.f1d', subject: 'Mathematics' as const },
    { icon: Camera, titleKey: 'landing.f2t', descKey: 'landing.f2d' },
    { icon: BookOpen, titleKey: 'landing.f3t', descKey: 'landing.f3d', subject: 'Physics' as const },
    { icon: PenLine, titleKey: 'auth.feature1', descKey: 'landing.s2d', subject: 'Chemistry' as const },
    { icon: Dumbbell, titleKey: 'nav.practice', descKey: 'landing.s3d', subject: 'Biology' as const },
    { icon: BarChart3, titleKey: 'nav.statistics', descKey: 'dashboard.subtitle', subject: 'General Knowledge' as const },
  ];

  const steps = [
    { n: '1', titleKey: 'landing.s1t', descKey: 'landing.s1d' },
    { n: '2', titleKey: 'landing.s2t', descKey: 'landing.s2d' },
    { n: '3', titleKey: 'landing.s3t', descKey: 'landing.s3d' },
  ];

  return (
    <div className="min-h-screen bg-surface">
      <nav className="sticky top-0 z-40 bg-card/85 backdrop-blur border-b border-line">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 max-w-7xl mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-sm">V</span>
            </div>
            <span className="text-lg font-bold tracking-tight text-ink">VeMate</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="h-9 w-9 rounded-lg border border-line text-muted hover:text-ink hover:bg-soft transition-colors flex items-center justify-center"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className="text-sm font-medium text-muted hover:text-ink px-3 sm:px-4 py-2 rounded-lg hover:bg-soft transition-colors"
            >
              {t('landing.ctaSecondary')}
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium bg-primary-600 text-white px-3 sm:px-4 py-2 rounded-lg shadow-sm hover:bg-primary-700 active:bg-primary-800 active:scale-[0.98] transition-all"
            >
              {t('landing.ctaPrimary')}
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <Background3D variant="hero" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-16 sm:pb-28 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-500/10 ring-1 ring-inset ring-primary-200/70 dark:ring-primary-500/25 px-3 py-1 rounded-full mb-6 animate-fade-up">
            {t('landing.badge')}
          </span>
          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-ink animate-fade-up d1">
            {t('landing.titleA')}
            <br />
            <span className="text-gradient">{t('landing.titleB')}</span>
          </h1>
          <p className="mt-6 text-lg text-muted max-w-2xl mx-auto leading-relaxed animate-fade-up d2">
            {t('landing.subtitle')}
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 animate-fade-up d3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-primary-600 text-white px-7 py-3 rounded-xl text-base font-semibold shadow-sm hover:bg-primary-700 hover:shadow-card-hover active:bg-primary-800 active:scale-[0.98] transition-all duration-150"
            >
              {t('landing.ctaPrimary')}
              <ArrowRight className="w-4.5 h-4.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center bg-card border border-line text-ink px-7 py-3 rounded-xl text-base font-semibold shadow-xs hover:bg-soft hover:border-line-strong active:scale-[0.98] transition-all duration-150"
            >
              {t('landing.ctaSecondary')}
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <h2 className="text-3xl font-bold tracking-tight text-ink text-center mb-3 animate-fade-up">
          {t('landing.howTitle')}
        </h2>
        <p className="text-muted text-center mb-12 animate-fade-up d1">{t('landing.subtitle')}</p>
        <div className="grid sm:grid-cols-3 gap-5 mb-20">
          {steps.map((step, i) => (
            <div
              key={step.n}
              className={`relative bg-card rounded-xl p-6 border border-line shadow-card animate-fade-up d${i + 1}`}
            >
              <span className="absolute -top-3.5 left-6 w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-bold flex items-center justify-center shadow-sm">
                {step.n}
              </span>
              <h3 className="text-base font-semibold text-ink mt-2 mb-1.5">{t(step.titleKey)}</h3>
              <p className="text-sm text-muted leading-relaxed">{t(step.descKey)}</p>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.titleKey}
                className={`bg-card rounded-xl p-6 border border-line shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 animate-fade-up d${(i % 3) + 1}`}
              >
                <div className="w-10 h-10 bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400 rounded-lg flex items-center justify-center mb-4">
                  {feature.subject ? (
                    <SubjectIcon subject={feature.subject} size={32} />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </div>
                <h3 className="text-base font-semibold text-ink mb-1.5">{t(feature.titleKey)}</h3>
                <p className="text-sm text-muted leading-relaxed">{t(feature.descKey)}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="bg-gradient-to-br from-primary-800 via-primary-700 to-primary-600 rounded-3xl py-16 px-8 text-center relative overflow-hidden">
          <Background3D variant="hero" />
          <div className="relative z-10">
            <h2 className="text-3xl font-bold tracking-tight text-white mb-3 animate-fade-up">
              {t('landing.ctaTitle')}
            </h2>
            <p className="text-primary-100 mb-8 animate-fade-up d1">{t('landing.ctaSub')}</p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-white text-primary-700 px-7 py-3 rounded-xl text-base font-semibold shadow-sm hover:bg-primary-50 active:scale-[0.98] transition-all animate-fade-up d2"
            >
              {t('landing.ctaBtn')}
              <ArrowRight className="w-4.5 h-4.5" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-8 border-t border-line text-center text-sm text-faint">
        VeMate — {t('landing.footer')}
      </footer>
    </div>
  );
}
