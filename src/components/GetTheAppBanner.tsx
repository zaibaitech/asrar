'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '../contexts/LanguageContext';
import { imageAlt } from '../lib/i18n/imageAlt';
import {
  PLAY_BADGE_SRC,
  appPageFromPath,
  isHomePath,
  playLang,
  playStoreUrl,
  type AppPage,
} from '../lib/playStore';

interface GetTheAppBannerProps {
  /** Hide while a modal/panel/overlay is open so it can never cover their content or controls. */
  suppressed?: boolean;
  /** Fires whenever the banner's actual rendered visibility changes, so the page can reserve space for it. */
  onVisibleChange?: (visible: boolean) => void;
  /**
   * `fixed` (default): the existing bottom bar.
   * `inline`: the same visual style, in the page flow (used after a calculator).
   */
  variant?: 'fixed' | 'inline';
  /** Fixed page id for Play / analytics attribution; inferred from the URL when omitted. */
  page?: AppPage;
}

const COPY = {
  en: {
    headline: 'Get the full experience — Download Asrāriya',
    sub: 'Personalised spiritual guidance · Dhikr · Abjad · Planetary Hours',
    iosHeadline: 'Install Asrār on your iPhone',
    iosTap: 'Tap',
    iosThen: 'then "Add to Home Screen"',
    playLabel: 'Get it on Google Play',
    dismiss: 'Dismiss',
  },
  fr: {
    headline: 'Téléchargez Asrāriya sur Android',
    sub: 'Guidance spirituelle personnalisée · Dhikr · Abjad · Heures planétaires',
    iosHeadline: 'Installer Asrār sur iPhone',
    iosTap: 'Appuyez sur',
    iosThen: 'puis « Sur l\'écran d\'accueil »',
    playLabel: 'Disponible sur Google Play',
    dismiss: 'Fermer',
  },
  ar: {
    headline: 'حمّل تطبيق أسراريّة',
    sub: 'حساب الجمل · برج الاسم واسم الأم · الساعات الكوكبية · الذكر',
    iosHeadline: 'ثبّت أسرار على iPhone',
    iosTap: 'اضغط',
    iosThen: 'ثم «إضافة إلى الشاشة الرئيسية»',
    playLabel: 'احصل عليه من Google Play',
    dismiss: 'إغلاق',
  },
  ur: {
    headline: 'اسراریہ ایپ حاصل کریں',
    sub: 'حسابِ جمل · نام اور والدہ کے نام سے برج · ساعاتِ کواکب · ذکر',
    iosHeadline: 'اپنے آئی فون پر اسرار انسٹال کریں',
    iosTap: 'ٹیپ کریں',
    iosThen: 'پھر «ہوم اسکرین میں شامل کریں» منتخب کریں',
    playLabel: 'Google Play سے حاصل کریں',
    dismiss: 'بند کریں',
  },
} as const;

export function GetTheAppBanner({
  suppressed = false,
  onVisibleChange,
  variant = 'fixed',
  page,
}: GetTheAppBannerProps) {
  const { uiLanguage } = useLanguage();
  const pathname = usePathname();
  const lang = playLang(uiLanguage);
  const copy = COPY[lang];
  const resolvedPage: AppPage = page ?? appPageFromPath(pathname ?? '/');
  const [visible, setVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const isInline = variant === 'inline';
  const isRtl = lang === 'ar' || lang === 'ur';

  useEffect(() => {
    // Don't show if already installed (running as standalone PWA)
    const isStandalone =
      ('standalone' in navigator && (navigator as { standalone?: boolean }).standalone === true) ||
      window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) return;

    // The fixed bar can be dismissed for the session; the in-flow card stays
    // visible so a landing-page visitor still sees it after a calculator result.
    if (!isInline) {
      const dismissed = sessionStorage.getItem('getAppBannerDismissed');
      if (dismissed) return;
    }

    const ua = navigator.userAgent;
    const isiOS = /iPad|iPhone|iPod/.test(ua) && !/MSStream/.test(ua);
    setIsIOS(isiOS);
    setVisible(true);
  }, [isInline]);

  const handleDismiss = () => {
    sessionStorage.setItem('getAppBannerDismissed', '1');
    setVisible(false);
  };

  const rendered = visible && !suppressed;

  useEffect(() => {
    onVisibleChange?.(rendered);
  }, [rendered, onVisibleChange]);

  if (!rendered) return null;

  // Homepage sits above MobileBottomNav (bottom-20); SEO pages have no nav, so dock to the bottom.
  const lifted = !isInline && isHomePath(pathname ?? '/');
  // MobileBottomNav adds env(safe-area-inset-bottom) below its tabs (iPhone home indicator),
  // so lift the bar by the same inset; otherwise it slides down over the nav on those phones.
  const liftedStyle = lifted ? ({ '--app-banner-bottom': 'calc(5rem + env(safe-area-inset-bottom, 0px))' } as React.CSSProperties) : undefined;
  const shellClass = isInline
    ? 'relative rounded-xl overflow-hidden border border-amber-400/30 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 shadow-2xl'
    : `fixed ${lifted ? 'bottom-[var(--app-banner-bottom,5rem)] md:bottom-0' : 'bottom-0'} left-0 right-0 z-[45] border-t border-amber-400/30 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 shadow-2xl`;

  // ── iOS Safari: show "Add to Home Screen" instructions ──
  if (isIOS) {
    return (
      <div
        className={shellClass}
        style={liftedStyle}
        lang={lang}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-800/60 border border-amber-400/20 flex items-center justify-center text-xl shadow-inner">
            ✨
          </div>
          <div className={`flex-1 min-w-0 ${isRtl ? 'font-arabic' : ''}`}>
            <p className="text-xs sm:text-sm font-bold text-amber-300 leading-tight">{copy.iosHeadline}</p>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug flex items-center gap-1 flex-wrap">
              <span>{copy.iosTap}</span>
              {/* iOS Share icon */}
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" className="inline w-4 h-4 fill-amber-300 flex-shrink-0">
                <path d="M30.3 13.7L25 8.4l-5.3 5.3-1.4-1.4L25 5.6l6.7 6.7z"/>
                <path d="M24 7h2v21h-2z"/>
                <path d="M35 40H15c-1.7 0-3-1.3-3-3V19c0-1.7 1.3-3 3-3h7v2h-7c-.6 0-1 .4-1 1v18c0 .6.4 1 1 1h20c.6 0 1-.4 1-1V19c0-.6-.4-1-1-1h-7v-2h7c1.7 0 3 1.3 3 3v18c0 1.7-1.3 3-3 3z"/>
              </svg>
              <span>{copy.iosThen}</span>
            </p>
          </div>
          {!isInline && (
            <button
              onClick={handleDismiss}
              className="flex-shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={copy.dismiss}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {!isInline && (
          <div className="flex justify-center pb-1">
            <div className="w-3 h-3 border-b-2 border-r-2 border-amber-400/50 rotate-45 translate-y-[-2px]" />
          </div>
        )}
      </div>
    );
  }

  // ── Android / desktop: show Google Play badge ──
  const playUrl = playStoreUrl(lang, resolvedPage);

  return (
    <div
      className={shellClass}
      style={liftedStyle}
      lang={lang}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
      <div className="max-w-6xl mx-auto px-4 py-2.5 sm:px-5 sm:py-3 flex items-center gap-3">
        <div className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-800/60 border border-amber-400/20 flex items-center justify-center text-xl sm:text-2xl shadow-inner">
          ✨
        </div>
        <div className={`flex-1 min-w-0 ${isRtl ? 'font-arabic' : ''}`}>
          <p className="text-xs sm:text-sm font-bold text-amber-300 leading-tight">{copy.headline}</p>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug hidden sm:block">{copy.sub}</p>
        </div>
        <a
          href={playUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0"
          aria-label={copy.playLabel}
          data-install-lang={lang}
          data-install-page={resolvedPage}
        >
          <img
            src={PLAY_BADGE_SRC[lang]}
            alt={imageAlt('googlePlayBadge', 'Get it on Google Play', uiLanguage)}
            className="h-9 sm:h-10 w-auto"
          />
        </a>
        {!isInline && (
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={copy.dismiss}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
