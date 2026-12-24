'use client';

import { useEffect } from 'react';
import { Info, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useServerText } from '../features/calculator/i18n/CalculatorTextContext';

export function CalculatorDisclaimerBanner({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useLanguage();
  const st = useServerText(); // Urdu on /ur/abjad (server HTML); identity elsewhere

  useEffect(() => {
    const dismissedTime = localStorage.getItem('disclaimerDismissedAt');
    if (dismissedTime) {
      const hoursSinceDismissed = (Date.now() - Number.parseInt(dismissedTime)) / (1000 * 60 * 60);
      if (hoursSinceDismissed < 24) {
        onDismiss();
      }
    }
  }, [onDismiss]);

  const handleDismiss = () => {
    localStorage.setItem('disclaimerDismissedAt', Date.now().toString());
    onDismiss();
  };

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 px-3 py-2 mb-2">
      <div className="flex items-start gap-2">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <strong>{st(t.disclaimer.title)}</strong> {st(t.disclaimer.message)}
          </p>
        </div>
        <button
          onClick={handleDismiss}
          className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex-shrink-0 p-1 -m-0.5 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          aria-label={st('Dismiss')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
