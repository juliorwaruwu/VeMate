import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import Background3D from '@/components/ui/Background3D';
import { useLang } from '@/i18n';

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { t } = useLang();

  const highlights = [t('auth.feature1'), t('auth.feature2'), t('auth.feature3')];

  return (
    <div className="min-h-screen bg-surface flex">
      <div className="hidden lg:flex lg:w-[45%] xl:w-[42%] bg-gradient-to-br from-primary-800 via-primary-700 to-primary-600 relative overflow-hidden">
        <Background3D variant="hero" />
        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full">
          <Link to="/" className="inline-flex items-center gap-2.5 animate-fade-up">
            <div className="w-9 h-9 bg-white/15 backdrop-blur rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">V</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-white">VeMate</span>
          </Link>

          <div>
            <h2 className="text-3xl xl:text-4xl font-bold text-white tracking-tight leading-tight animate-fade-up d1">
              {t('landing.titleA')}
              <br />
              {t('landing.titleB')}
            </h2>
            <ul className="mt-8 space-y-3.5">
              {highlights.map((h, i) => (
                <li
                  key={h}
                  className={`flex items-center gap-3 text-sm text-primary-100 animate-fade-up d${i + 2}`}
                >
                  <CheckCircle2 className="w-4.5 h-4.5 text-primary-200 shrink-0" />
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-primary-200/80">{t('landing.footer')}</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12 relative">
        <div className="w-full max-w-md relative z-10">
          <div className="lg:hidden flex justify-center mb-8 animate-fade-up">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-sm">
                <span className="text-white font-bold">V</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-ink">VeMate</span>
            </Link>
          </div>

          <div className="bg-card border border-line rounded-2xl shadow-card p-6 sm:p-8 animate-scale-in">
            <h1 className="text-xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-sm text-muted mb-6">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
