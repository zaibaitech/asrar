'use client';

import { useEffect, useState } from 'react';
import { ManzilOfTodayCard } from '@/src/components/planetary/ManzilOfTodayCard';
import { useTrackResult } from '@/src/lib/useAnalytics';
import { getCurrentLunarMansion, type LunarMansion } from '@/src/lib/lunarMansions';
import { ShareCardActions } from '@/src/features/shareCard/ShareCardActions';
import { mapManzilCard } from '@/src/features/shareCard/mappers';

export function ManazilHubClient({ language }: { language: 'en' | 'fr' }) {
  // Today's manzil card is the hub's result.
  useTrackResult('manazil', true, { once: true });
  // Same calculation and refresh rhythm as ManzilOfTodayCard, for the reflection card.
  const [mansion, setMansion] = useState<LunarMansion | null>(null);
  useEffect(() => {
    const update = () => setMansion(getCurrentLunarMansion(new Date()).mansion);
    update();
    const id = setInterval(update, 60 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <ManzilOfTodayCard language={language} allowExpand />
      {mansion && (
        <div className="mt-3 flex justify-center">
          <ShareCardActions tool="manazil" build={(ctx) => mapManzilCard(mansion, ctx)} />
        </div>
      )}
    </>
  );
}
