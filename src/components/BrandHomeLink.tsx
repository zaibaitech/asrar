import type { ReactNode } from 'react';
import AsrarLogo from '@/src/components/AsrarLogo';

/**
 * The colour Asrār mark followed by an existing home/back link label.
 * The whole thing links to the given (localized) home. Server-safe: it
 * takes the href and label from the caller and adds no text of its own.
 */
export function BrandHomeLink({
  href,
  children,
  size = 24,
  className = 'text-slate-500 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-400',
}: {
  href: string;
  children: ReactNode;
  size?: number;
  className?: string;
}) {
  return (
    <a href={href} className={`group inline-flex items-center gap-2 min-h-[24px] hover:underline ${className}`}>
      <span aria-hidden="true" className="shrink-0">
        <AsrarLogo size={size} variant="icon" element="aether" />
      </span>
      <span>{children}</span>
    </a>
  );
}

export default BrandHomeLink;
