/** /ur/plus/cancel: noindex (not on INDEXABLE_UR_PATHS; layout default + X-Robots-Tag), not in the sitemap or hreflang. */
import type { Metadata } from 'next';
import { urduMetadata } from '@/src/lib/urMetadata';
import { PlusCancelPage } from '@/src/features/billing/PlusViews';

export const metadata: Metadata = urduMetadata('/plus/cancel');

export default function Page() {
  return <PlusCancelPage />;
}
