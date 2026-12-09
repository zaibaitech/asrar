import type { Metadata } from 'next';

/**
 * /ar app mirror of the sign-in page: the English route served with the Arabic
 * UI (RTL via the (ar) root layout). Stays noindex like the English /auth page.
 */
export { default } from '@/app/(site)/auth/page';

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  robots: { index: false, follow: false },
};
