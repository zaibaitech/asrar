/**
 * /ar app mirror of /plus/ilm-al-hisab/ghalib-wal-maghlub (noindex: AR_MIRROR_EXTRA, X-Robots-Tag in middleware).
 * Lives in the (ar) route group so the server renders <html lang="ar" dir="rtl">.
 */
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'أسرار بلس · Asrār Plus', robots: { index: false, follow: false } };

export { default } from '@/app/(site)/plus/ilm-al-hisab/ghalib-wal-maghlub/page';
