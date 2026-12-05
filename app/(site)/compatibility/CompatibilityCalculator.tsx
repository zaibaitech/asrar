'use client';

import { CompatibilityPanel } from '@/src/features/compatibility';
import { GetTheAppBanner } from '@/src/components/GetTheAppBanner';

/**
 * The home app's CompatibilityPanel, rendered unchanged (no props, original
 * styling and behaviour) — exactly what the app shows in its modal.
 */
export function CompatibilityCalculator() {
  return (
    <>
      <CompatibilityPanel />
      <div className="max-w-6xl mx-auto px-3 sm:px-4 mt-4">
        <GetTheAppBanner variant="inline" page="compatibility" />
      </div>
    </>
  );
}
