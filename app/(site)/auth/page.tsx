'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { Mail, Lock, UserPlus, LogIn, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import AsrarLogo from '@/src/components/AsrarLogo';
import SupabaseConfigNotice, { authErrorMessage } from '@/src/components/auth/SupabaseConfigNotice';
import { equivalentLocalePath } from '@/src/lib/i18nRoutes';

type AuthMode = 'signin' | 'signup' | 'reset';

/** Legal pages already linked from the Asrariya mobile app (profile screen). */
const PRIVACY_URL = 'https://zaibaitech.github.io/asrar-mobile/privacy.html';
const TERMS_URL = 'https://zaibaitech.github.io/asrar-mobile/terms.html';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthPageContent />
    </Suspense>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signInWithEmail, signUpWithEmail, resetPassword, isConfigured } = useAuth();
  const { t, uiLanguage } = useLanguage();
  const a = t.auth;

  // Returning users are the majority: open on Sign In. ?mode=signup opens Create Account.
  const [mode, setMode] = useState<AuthMode>(searchParams?.get('mode') === 'signup' ? 'signup' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams?.get('mode') === 'signup') setMode('signup');
  }, [searchParams]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
  };

  const homeHref = equivalentLocalePath('/', uiLanguage) ?? '/';

  /** Our own inline validation (the form is noValidate, so the browser bubble never shows). */
  const validate = (): string | null => {
    const trimmed = email.trim();
    if (!trimmed) return a.emailRequired;
    if (!EMAIL_RE.test(trimmed)) return a.emailInvalid;
    if (mode !== 'reset') {
      if (!password) return a.passwordRequired;
      if (mode === 'signup' && password.length < 6) return a.passwordTooShort;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }

    setIsLoading(true);

    try {
      if (mode === 'reset') {
        const { error } = await resetPassword(email);
        if (error) {
          setError(authErrorMessage(error.message, a.resetFailed, isConfigured));
        } else {
          setSuccess(a.resetSent);
          setTimeout(() => {
            setMode('signin');
            setSuccess(null);
          }, 3000);
        }
      } else if (mode === 'signup') {
        const { error } = await signUpWithEmail(email, password);
        if (error) {
          setError(authErrorMessage(error.message, a.signUpFailed, isConfigured));
        } else {
          setSuccess(a.accountCreated);
          setTimeout(() => {
            router.push('/profile/setup');
          }, 1500);
        }
      } else {
        const { error } = await signInWithEmail(email, password);
        if (error) {
          setError(authErrorMessage(error.message, a.signInFailed, isConfigured));
        } else {
          setSuccess(a.signedIn);
          setTimeout(() => {
            router.push('/');
          }, 1000);
        }
      }
    } catch (err) {
      console.error('Authentication error:', err);
      setError(a.unexpectedError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4 pt-8 pb-32 overflow-y-auto">
      <div className="w-full max-w-md lg:max-w-4xl my-auto">
        {/* Back to Home */}
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-6 lg:mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {a.backToHome}
        </Link>

        <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:rounded-2xl lg:shadow-xl lg:overflow-hidden lg:bg-white lg:dark:bg-slate-800">
          {/* Desktop brand panel: existing logo, name and footer tagline. Hidden on mobile. */}
          <aside
            aria-hidden="true"
            className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-indigo-600 to-purple-600 text-white p-10"
          >
            <div className="flex items-center gap-3">
              <AsrarLogo size={48} variant="icon" element="aether" animate={false} />
              <div>
                <p className="text-2xl font-bold leading-tight">أسرار</p>
                <p className="text-sm text-indigo-100">Asrār</p>
              </div>
            </div>
            <p className="text-lg font-medium text-indigo-50 leading-relaxed">{a.brandTagline}</p>
          </aside>

          {/* Auth Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 lg:rounded-none lg:shadow-none">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="mx-auto mb-4 flex justify-center lg:hidden">
                <AsrarLogo size={64} variant="icon" element="aether" animate={true} />
              </div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                {mode === 'signin' && a.welcomeBack}
                {mode === 'signup' && a.createAccount}
                {mode === 'reset' && a.resetPassword}
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                {mode === 'signin' && a.signInSubtitle}
                {mode === 'signup' && a.signUpSubtitle}
                {mode === 'reset' && a.resetSubtitle}
              </p>
            </div>

            {/* Supabase Configuration Warning */}
            {!isConfigured && (
              <SupabaseConfigNotice
                urlSet={Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)}
                keySet={Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)}
              />
            )}

            {/* Error/Success Messages */}
            {error && (
              <div role="alert" className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {success && (
              <div role="status" className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-700 dark:text-green-300">{success}</p>
              </div>
            )}

            {/* Form: noValidate so the browser's native bubble is replaced by the styled alert above. */}
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {a.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input data-clarity-mask="true"
                    id="email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="your@email.com"
                    className={`w-full ps-12 pe-4 py-3.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password (not shown for reset) */}
              {mode !== 'reset' && (
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {a.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input data-clarity-mask="true"
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className={`w-full ps-12 pe-12 py-3.5 border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute end-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      aria-label={showPassword ? a.hidePassword : a.showPassword}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {a.passwordHint}
                    </p>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:from-indigo-400 disabled:to-purple-400 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/30"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {a.processing}
                  </>
                ) : (
                  <>
                    {mode === 'signin' && <><LogIn className="w-5 h-5 rtl:-scale-x-100" /> {a.signIn}</>}
                    {mode === 'signup' && <><UserPlus className="w-5 h-5" /> {a.createAccount}</>}
                    {mode === 'reset' && <><Mail className="w-5 h-5" /> {a.sendResetLink}</>}
                  </>
                )}
              </button>
            </form>

            {/* Mode Switchers */}
            <div className="mt-8 text-center space-y-3">
              {mode === 'signin' && (
                <>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {a.noAccount}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      {a.signUp}
                    </button>
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                    >
                      {a.forgotPassword}
                    </button>
                  </p>
                </>
              )}

              {mode === 'signup' && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {a.haveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                  >
                    {a.signInLink}
                  </button>
                </p>
              )}

              {mode === 'reset' && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {a.rememberPassword}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                  >
                    {a.signInLink}
                  </button>
                </p>
              )}
            </div>

            {/* Optional Note */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
              <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                {a.optionalBefore}{' '}
                <Link href={homeHref} className="text-indigo-600 dark:text-indigo-400 hover:underline">
                  {a.optionalLink}
                </Link>{' '}
                {a.optionalAfter}
              </p>
              {/* Privacy and Terms (same pages the Asrariya app links to) */}
              <p className="mt-3 text-xs text-center text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-center gap-x-2">
                <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">
                  {a.privacyPolicy}
                </a>
                <span aria-hidden="true">·</span>
                <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">
                  {a.termsOfService}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
