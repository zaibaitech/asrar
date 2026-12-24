/** /ur/plus/success: noindex (not on INDEXABLE_UR_PATHS; layout default + X-Robots-Tag), not in the sitemap or hreflang. */
import type { Metadata } from 'next';
import { urduMetadata } from '@/src/lib/urMetadata';
import { PlusSuccessPage } from '@/src/features/billing/PlusViews';

export const metadata: Metadata = urduMetadata('/plus/success');

export default function Page() {
  return <PlusSuccessPage />;
}
