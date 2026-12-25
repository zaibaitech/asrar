import { NextResponse } from 'next/server';
import { surahAyat } from '@/src/data/tanzil/quran';

/** One sūrah of the Tanzil quran-simple text, prerendered for 1..114. */
export const dynamic = 'force-static';

export function generateStaticParams() {
  return Array.from({ length: 114 }, (_, i) => ({ n: String(i + 1) }));
}

export function GET(_req: Request, { params }: { params: { n: string } }) {
  const n = Number(params.n);
  const ayat = surahAyat(n);
  if (!ayat) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json(
    {
      surah: n,
      ayat,
      attribution: 'Tanzil Quran Text (Simple), Tanzil Project, https://tanzil.net — CC BY 3.0',
    },
    { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable' } }
  );
}
