import { useRef, useState } from 'react';
import {
  User,
  KeyRound,
  Palette,
  Languages,
  Sun,
  Moon,
  Monitor,
  ShieldCheck,
  Fingerprint,
  CalendarDays,
  Camera,
  Trash2,
  Check,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, type Theme } from '@/contexts/ThemeContext';
import { useLang, formatDate, type Lang } from '@/i18n';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Input, { Label } from '@/components/ui/Input';
import { Alert } from '@/components/ui/Feedback';
import { cn } from '@/lib/utils';

type TabId = 'profile' | 'appearance' | 'language' | 'security' | 'account';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function OptionCard({
  selected,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all duration-150 active:scale-[0.97]',
        selected
          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/10 ring-2 ring-primary-500/20'
          : 'border-line hover:border-line-strong hover:bg-soft'
      )}
    >
      <Icon
        className={cn('w-5 h-5', selected ? 'text-primary-600 dark:text-primary-400' : 'text-faint')}
      />
      <span className={cn('text-sm font-medium', selected ? 'text-ink' : 'text-muted')}>{label}</span>
      {hint && <span className="text-xs text-faint leading-snug">{hint}</span>}
    </button>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up">
      <h2 className="text-lg font-semibold text-ink tracking-tight">{title}</h2>
      <p className="text-sm text-muted mt-0.5 mb-6">{description}</p>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLang();

  const [tab, setTab] = useState<TabId>('profile');

  const [name, setName] = useState(user?.name ?? '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const tabs: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: t('settings.profile'), icon: User },
    { id: 'appearance', label: t('settings.appearance'), icon: Palette },
    { id: 'language', label: t('settings.language'), icon: Languages },
    { id: 'security', label: t('settings.security'), icon: KeyRound },
    { id: 'account', label: t('settings.account'), icon: ShieldCheck },
  ];

  const saveName = async () => {
    setNameMsg(null);
    if (!name.trim()) {
      setNameMsg({ tone: 'error', text: t('settings.errNameRequired') });
      return;
    }
    setNameSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { name: name.trim() } });
    setNameSaving(false);
    if (error) {
      setNameMsg({ tone: 'error', text: error.message });
    } else {
      setNameMsg({ tone: 'success', text: t('settings.savedName') });
    }
  };

  const uploadAvatar = async (file: File) => {
    setAvatarMsg(null);
    if (!file.type.startsWith('image/')) {
      setAvatarMsg({ tone: 'error', text: t('settings.photoInvalid') });
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarMsg({ tone: 'error', text: t('settings.photoTooBig') });
      return;
    }
    if (!user) return;

    setAvatarUploading(true);
    try {
      const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { contentType: file.type, upsert: true });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: data.publicUrl },
      });
      if (updateError) throw updateError;

      setAvatarMsg({ tone: 'success', text: t('settings.photoSaved') });
    } catch (err: any) {
      setAvatarMsg({ tone: 'error', text: err?.message || t('settings.photoError') });
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeAvatar = async () => {
    setAvatarMsg(null);
    setAvatarUploading(true);
    try {
      const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } });
      if (error) throw error;
      setAvatarMsg({ tone: 'success', text: t('settings.photoRemoved') });
    } catch (err: any) {
      setAvatarMsg({ tone: 'error', text: err?.message || t('settings.photoError') });
    } finally {
      setAvatarUploading(false);
    }
  };

  const savePassword = async () => {
    setPassMsg(null);
    if (password.length < 8) {
      setPassMsg({ tone: 'error', text: t('settings.errPassShort') });
      return;
    }
    if (password !== confirm) {
      setPassMsg({ tone: 'error', text: t('settings.errPassMismatch') });
      return;
    }
    setPassSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPassSaving(false);
    if (error) {
      setPassMsg({ tone: 'error', text: error.message });
    } else {
      setPassword('');
      setConfirm('');
      setPassMsg({ tone: 'success', text: t('settings.savedPassword') });
    }
  };

  const themeOptions: { value: Theme; icon: typeof Sun; label: string; hint: string }[] = [
    { value: 'light', icon: Sun, label: t('settings.themeLight'), hint: t('settings.themeLightDesc') },
    { value: 'dark', icon: Moon, label: t('settings.themeDark'), hint: t('settings.themeDarkDesc') },
    { value: 'system', icon: Monitor, label: t('settings.themeSystem'), hint: t('settings.themeSystemDesc') },
  ];

  const langOptions: { value: Lang; label: string; sub: string }[] = [
    { value: 'en', label: t('settings.langEn'), sub: 'English' },
    { value: 'id', label: t('settings.langId'), sub: 'Indonesian' },
  ];

  const initials = (user?.name ?? 'U').charAt(0).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto">
      <div className="animate-fade-up">
        <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      </div>

      <div className="mt-6 flex flex-col lg:flex-row gap-6">
        <nav
          aria-label={t('settings.title')}
          className="lg:w-56 shrink-0 animate-fade-up d1"
        >
          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1 lg:sticky lg:top-24">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                  tab === id
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-300'
                    : 'text-muted hover:text-ink hover:bg-soft'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </nav>

        <div className="flex-1 min-w-0 bg-card border border-line rounded-xl shadow-card p-6 sm:p-8">
          {tab === 'profile' && (
            <Section title={t('settings.profile')} description={t('settings.profileDesc')}>
              <div className="space-y-5">
                <div className="flex items-center gap-5 flex-wrap">
                  <div className="relative shrink-0">
                    {user?.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.name}
                        className="w-20 h-20 rounded-full object-cover ring-2 ring-line"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 flex items-center justify-center text-2xl font-bold select-none ring-2 ring-line">
                        {initials}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={avatarUploading}
                      aria-label={t('settings.changePhoto')}
                      title={t('settings.changePhoto')}
                      className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-sm ring-2 ring-card hover:bg-primary-700 transition-colors disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadAvatar(f);
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{user?.name}</p>
                    <p className="text-xs text-faint truncate">{user?.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={avatarUploading}>
                        <Camera className="w-3.5 h-3.5" />
                        {t('settings.changePhoto')}
                      </Button>
                      {user?.avatar_url && (
                        <Button variant="ghost" size="sm" onClick={removeAvatar} disabled={avatarUploading}>
                          <Trash2 className="w-3.5 h-3.5" />
                          {t('settings.removePhoto')}
                        </Button>
                      )}
                    </div>
                  </div>
                  {avatarUploading && (
                    <span className="inline-flex items-center gap-2 text-xs text-muted">
                      <span className="w-3.5 h-3.5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                      {t('settings.uploading')}
                    </span>
                  )}
                </div>

                {avatarMsg && <Alert tone={avatarMsg.tone}>{avatarMsg.text}</Alert>}

                <div className="border-t border-line pt-5 space-y-4 max-w-md">
                  <div>
                    <Label htmlFor="settings-name">{t('settings.nameLabel')}</Label>
                    <Input
                      id="settings-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={user?.name}
                    />
                  </div>
                  <div>
                    <Label htmlFor="settings-email">{t('settings.emailLabel')}</Label>
                    <Input id="settings-email" value={user?.email ?? ''} disabled />
                    <p className="mt-1.5 text-xs text-faint">{t('settings.emailDesc')}</p>
                  </div>
                  {nameMsg && <Alert tone={nameMsg.tone}>{nameMsg.text}</Alert>}
                  <Button onClick={saveName} disabled={nameSaving}>
                    {nameSaving ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </div>
            </Section>
          )}

          {tab === 'appearance' && (
            <Section title={t('settings.appearance')} description={t('settings.appearanceDesc')}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-md">
                {themeOptions.map((opt) => (
                  <OptionCard
                    key={opt.value}
                    selected={theme === opt.value}
                    onClick={() => setTheme(opt.value)}
                    icon={opt.icon}
                    label={opt.label}
                    hint={opt.hint}
                  />
                ))}
              </div>
            </Section>
          )}

          {tab === 'language' && (
            <Section title={t('settings.language')} description={t('settings.languageDesc')}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
                {langOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLang(opt.value)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border p-4 text-left transition-all duration-150 active:scale-[0.97]',
                      lang === opt.value
                        ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-500/10 ring-2 ring-primary-500/20'
                        : 'border-line hover:border-line-strong hover:bg-soft'
                    )}
                  >
                    <span
                      className={cn(
                        'w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0',
                        lang === opt.value ? 'bg-primary-600 text-white' : 'bg-soft text-faint'
                      )}
                    >
                      {lang === opt.value ? <Check className="w-4 h-4" /> : opt.value.toUpperCase()}
                    </span>
                    <span>
                      <span className={cn('block text-sm font-medium', lang === opt.value ? 'text-ink' : 'text-muted')}>
                        {opt.label}
                      </span>
                      <span className="block text-xs text-faint">{opt.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Section>
          )}

          {tab === 'security' && (
            <Section title={t('settings.password')} description={t('settings.passwordDesc')}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  savePassword();
                }}
                className="space-y-4 max-w-md"
              >
                <div>
                  <Label htmlFor="new-password">{t('settings.newPassword')}</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>
                <div>
                  <Label htmlFor="confirm-password">{t('settings.confirmPassword')}</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>
                {passMsg && <Alert tone={passMsg.tone}>{passMsg.text}</Alert>}
                <Button type="submit" disabled={passSaving}>
                  {passSaving ? t('common.saving') : t('settings.updatePassword')}
                </Button>
              </form>
            </Section>
          )}

          {tab === 'account' && (
            <Section title={t('settings.account')} description={user?.email ?? ''}>
              <dl className="space-y-4 text-sm max-w-md">
                <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
                  <dt className="flex items-center gap-2.5 text-muted">
                    <CalendarDays className="w-4 h-4 text-faint shrink-0" />
                    {t('settings.memberSince')}
                  </dt>
                  <dd className="font-medium text-ink">
                    {user?.created_at
                      ? formatDate(user.created_at, lang, { dateStyle: 'long' })
                      : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
                  <dt className="flex items-center gap-2.5 text-muted">
                    <Fingerprint className="w-4 h-4 text-faint shrink-0" />
                    {t('settings.userId')}
                  </dt>
                  <dd className="font-mono text-xs text-ink truncate">{user?.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="flex items-center gap-2.5 text-muted">
                    <ShieldCheck className="w-4 h-4 text-faint shrink-0" />
                    {t('settings.planLabel')}
                  </dt>
                  <dd>
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-200/70 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-500/25">
                      {t('settings.planFree')}
                    </span>
                  </dd>
                </div>
              </dl>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
