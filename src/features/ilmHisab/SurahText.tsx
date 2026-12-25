'use client';

/**
 * The whole sūrah, āyah by āyah, from the bundled Tanzil quran-simple text.
 * Fetched per sūrah from /api/quran/surah/[n] so the Qur'an never ships in
 * the client bundle. The text is shown verbatim; for sūrahs other than 1 and
 * 9 the basmala that opens āyah 1 in the Tanzil file is shown on its own line.
 */
import { useEffect, useState } from 'react';
import { QURAN_META } from '@/src/features/calculator/lib/quranMeta';
import { fill, hisabStrings } from './i18n';

// Tanzil's exact code points (shadda before the vowel, tatweel before the dagger alif).
const BASMALA = '\u0628\u0650\u0633\u0652\u0645\u0650\u0020\u0627\u0644\u0644\u0651\u064e\u0647\u0650\u0020\u0627\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650\u0020\u0627\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650';
/** "Qur’an text: Tanzil Project (tanzil.net), CC BY 3.0" → text before and after "(tanzil.net)". */
function attributionParts(text: string, link: string): [string, string] {
  const marker = `(${link})`;
  const i = text.indexOf(marker);
  return i < 0 ? [`${text} `, ''] : [text.slice(0, i), text.slice(i + marker.length)];
}
const toArabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export function SurahText({ surah, lang }: { surah: number; lang: string }) {
  const s = hisabStrings(lang);
  const [ayat, setAyat] = useState<string[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setAyat(null);
    setError(false);
    fetch(`/api/quran/surah/${surah}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { ayat: string[] }) => alive && setAyat(d.ayat))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [surah]);

  const meta = QURAN_META[surah];
  const splitBasmala = surah !== 1 && surah !== 9 && ayat?.[0]?.startsWith(`${BASMALA} `);

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-arabic text-xl font-bold text-slate-900 dark:text-white" lang="ar" dir="rtl">
          سورة {meta.nameAr}
        </h3>
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{fill(s.surah.ayat, { n: meta.totalAyahs })}</span>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">{s.surah.loadError}</p>
      ) : !ayat ? (
        <p role="status" className="text-sm text-slate-500 dark:text-slate-400">{s.surah.loading}</p>
      ) : (
        <div lang="ar" dir="rtl" className="font-arabic text-xl leading-[2.4] text-slate-900 dark:text-slate-100" data-no-ar>
          {splitBasmala ? <p className="mb-2 text-center">{BASMALA}</p> : null}
          <p>
            {ayat.map((a, i) => (
              <span key={i}>
                {i === 0 && splitBasmala ? a.slice(BASMALA.length + 1) : a}{' '}
                <span className="text-base text-purple-700 dark:text-purple-300">﴿{toArabicDigits(i + 1)}﴾</span>{' '}
              </span>
            ))}
          </p>
        </div>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {attributionParts(s.surah.attribution, s.surah.attributionLink)[0]}(
        <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          {s.surah.attributionLink}
        </a>
        ){attributionParts(s.surah.attribution, s.surah.attributionLink)[1]}
      </p>
    </div>
  );
}
