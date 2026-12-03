import { useEffect, useState } from 'react';
import { useBusy } from '../lib/busy';

// Shows "Please wait a moment…" while the site is loading. Waits briefly first, so quick actions don't flicker.
export function LoadingOverlay() {
  const busy = useBusy();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!busy) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), 250);
    return () => clearTimeout(t);
  }, [busy]);
  if (!show) return null;
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-50 grid place-items-center bg-bg/70">
      <div className="panel flex items-center gap-4 px-6 py-5 shadow-lg">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
        <p className="text-lg">Please wait a moment…</p>
      </div>
    </div>
  );
}
