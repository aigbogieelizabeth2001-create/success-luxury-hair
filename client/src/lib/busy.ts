import { useSyncExternalStore } from 'react';

// Counts the requests that are still loading, so the site can show "please wait".
let count = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function startBusy() {
  count += 1;
  notify();
}
export function endBusy() {
  count = Math.max(0, count - 1);
  notify();
}
export function useBusy(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => count > 0,
  );
}

// Wraps the browser's fetch, so every request to the server is counted.
export function installBusyTracker() {
  const original = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    startBusy();
    try {
      return await original(...args);
    } finally {
      endBusy();
    }
  };
}
