/** /ur/plus/ilm-al-hisab: noindex (not on INDEXABLE_UR_PATHS; layout default + X-Robots-Tag), not in the sitemap or hreflang. */
import type { Metadata } from 'next';
import { urduMetadata } from '@/src/lib/urMetadata';
import { IlmHisabHubPage } from '@/src/features/ilmHisab/IlmHisabPages';

export const metadata: Metadata = urduMetadata('/plus/ilm-al-hisab');

export default function Page() {
  return <IlmHisabHubPage />;
}
