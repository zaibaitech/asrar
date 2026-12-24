'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { Language } from '../lib/translations';
import { toLang, trackEvent } from '../lib/analytics';
import { equivalentLocalePath } from '../lib/i18nRoutes';

const OPTIONS: { code: Language; label: string; title: string }[] = [
  { code: 'en', label: 'EN', title: 'English' },
  { code: 'fr', label: 'FR', title: 'Français' },
  { code: 'ar', label: 'AR', title: 'العربية' },
  { code: 'ur', label: 'اردو', title: 'اردو' },
];

function optionClass(active: boolean): string {
  return `px-3 py-1.5 rounded-md font-medium text-sm transition-all ${
    active
      ? 'bg-indigo-600 text-white shadow-sm'
      : 'bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
  }`;
}

function menuItemClass(active: boolean): string {
  return `flex w-full items-center justify-between gap-3 px-3 py-2.5 text-sm text-start transition-colors ${
    active
      ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/50 dark:text-indigo-300'
      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60'
  }`;
}

/** One language option: a real link when the page has a localized equivalent, else a button. */
function OptionLink({
  code,
  label,
  title,
  className,
  active,
  pathname,
  onSelect,
  role,
  children,
}: {
  code: Language;
  label: string;
  title: string;
  className: string;
  active: boolean;
  pathname: string;
  onSelect: (code: Language) => void;
  role?: 'menuitem';
  children?: React.ReactNode;
}) {
  const href = equivalentLocalePath(pathname, code);
  const pressed = role ? undefined : active;
  const current = role && active ? 'true' : undefined;
  if (href) {
    return (
      <a
        href={href}
        hrefLang={code}
        title={title}
        role={role}
        aria-pressed={pressed}
        aria-current={current}
        className={className}
        onClick={() => onSelect(code)}
      >
        {children ?? label}
      </a>
    );
  }
  return (
    <button type="button" onClick={() => onSelect(code)} title={title} role={role} aria-pressed={pressed} aria-current={current} className={className}>
      {children ?? label}
    </button>
  );
}

export default function LanguageToggle() {
  const { uiLanguage, setLanguage } = useLanguage();
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const switchTo = (code: Language) => {
    if (code !== uiLanguage) trackEvent('language_switch', { from: toLang(uiLanguage), to: toLang(code) });
    setLanguage(code);
    setOpen(false);
  };

  // Close the mobile menu on an outside tap or Escape. Language names stay in their own script (data-no-ar).
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeOption = OPTIONS.find((o) => o.code === uiLanguage) ?? OPTIONS[0];

  return (
    <>
      {/* md and up: the 4-button pill bar */}
      <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
        {OPTIONS.map((o) => (
          <OptionLink key={o.code} {...o} className={optionClass(uiLanguage === o.code)} active={uiLanguage === o.code} pathname={pathname} onSelect={switchTo} />
        ))}
      </div>

      {/* Below md: one compact trigger + menu */}
      <div ref={rootRef} className="relative md:hidden">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          title={activeOption.title}
          className="inline-flex h-9 items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors touch-manipulation"
        >
          <span>{activeOption.label}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {open && (
          <div
            id={menuId}
            role="menu"
            aria-label={activeOption.title}
            data-no-ar
            className="absolute end-0 top-full z-50 mt-1.5 w-40 overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 shadow-lg"
          >
            {OPTIONS.map((o) => {
              const active = uiLanguage === o.code;
              return (
                <OptionLink key={o.code} {...o} role="menuitem" className={menuItemClass(active)} active={active} pathname={pathname} onSelect={switchTo}>
                  <span>{o.label}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400" lang={o.code}>
                    {o.title}
                  </span>
                </OptionLink>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
