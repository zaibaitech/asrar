import type { Metadata } from 'next';

/**
 * /ur mirror of the sign-in page: the English route served with the Urdu UI
 * (RTL via the (ur) root layout). Stays noindex like the English /auth page.
 */
export { default } from '@/app/(site)/auth/page';

export const metadata: Metadata = {
  title: 'سائن ان',
  robots: { index: false, follow: false },
};
