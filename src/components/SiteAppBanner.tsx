'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { GetTheAppBanner } from './GetTheAppBanner';
import { isHomePath } from '../lib/playStore';

/**
 * Fixed "get the app" bar for every page except the homepage shell, which
 * already mounts GetTheAppBanner itself (and needs to hide it under modals).
 * A spacer keeps the last content from sitting under the bar.
 */
export function SiteAppBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  if (isHomePath(pathname ?? '/')) return null;

  return (
    <>
      <GetTheAppBanner onVisibleChange={setVisible} />
      {visible ? <div aria-hidden className="h-16 md:h-[4.25rem]" /> : null}
    </>
  );
}
