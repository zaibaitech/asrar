/** /ur/plus/ilm-al-hisab/surah-for-need: noindex (not on INDEXABLE_UR_PATHS; layout default + X-Robots-Tag), not in the sitemap or hreflang. */
import type { Metadata } from 'next';
import { urduMetadata } from '@/src/lib/urMetadata';
import { SurahForNeedPage } from '@/src/features/ilmHisab/IlmHisabPages';

export const metadata: Metadata = urduMetadata('/plus/ilm-al-hisab/surah-for-need');

export default function Page() {
  return <SurahForNeedPage />;
}
