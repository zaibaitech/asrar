/** /ur/plus/ilm-al-hisab/greatest-name: noindex (not on INDEXABLE_UR_PATHS; layout default + X-Robots-Tag), not in the sitemap or hreflang. */
import type { Metadata } from 'next';
import { urduMetadata } from '@/src/lib/urMetadata';
import { GreatestNamePage } from '@/src/features/ilmHisab/IlmHisabPages';

export const metadata: Metadata = urduMetadata('/plus/ilm-al-hisab/greatest-name');

export default function Page() {
  return <GreatestNamePage />;
}
