import type { Metadata } from 'next';

// Pricing, Checkout return and download pages: never indexed (also X-Robots-Tag
// on /fr, /ar and /ur via middleware) and not in the sitemap.
export const metadata: Metadata = {
  title: 'Asrār Plus',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
