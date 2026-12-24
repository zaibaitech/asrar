'use client';

/** Saved-profile limit message: free users get a link to Asrār Plus (up to 10); Plus users just see the limit. */
import Link from 'next/link';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { plusHref } from '@/src/features/billing/links';

export function LimitReachedMessage({ isPlus, className = '', linkClassName = '' }: { isPlus: boolean; className?: string; linkClassName?: string }) {
  const { t, uiLanguage } = useLanguage();
  const s = t.savedProfiles;
  if (isPlus) return <p className={className}>{s.limitReachedPlus}</p>;
  return (
    <p className={className}>
      {s.limitReached}{' '}
      <Link href={plusHref(uiLanguage)} className={`font-semibold underline underline-offset-2 ${linkClassName}`}>
        {s.upgradeLink}
      </Link>
    </p>
  );
}
