'use client';

import Link from 'next/link';
import { Home } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import ProfileView from '@/src/components/ProfileView';
import SavedProfilesSection from '@/src/components/savedProfiles/SavedProfilesSection';
import AsrarLogo from '@/src/components/AsrarLogo';
import { localizedHomeHref } from '@/src/lib/localizedHome';

export default function ProfilePage() {
  const { t, language, uiLanguage } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 py-6 sm:py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AsrarLogo size={40} variant="icon" element="aether" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.profile.title}
            </h1>
          </div>
          <Link
            href={localizedHomeHref(uiLanguage)}
            className="flex shrink-0 items-center gap-2 px-3 sm:px-4 py-2 min-h-[44px] min-w-[44px] justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.plus.home}</span>
          </Link>
        </div>
        
        <ProfileView />
        <SavedProfilesSection />
      </div>
    </div>
  );
}
