// Feature 011 (research R4): whether the app can reach the server. The browser's online flag is not
// enough (it stays true on a dead connection), so the API client also reports requests that never
// got an answer. Kept free of React so the API client can import it.

type Listener = () => void;
const listeners = new Set<Listener>();
let lastRequestFailed = false;

function notify(): void {
  for (const listener of listeners) listener();
}

/** Called by the API client after each request: false when no answer arrived at all. */
export function reportNetworkResult(answered: boolean): void {
  if (lastRequestFailed === !answered) return;
  lastRequestFailed = !answered;
  notify();
}

export function isOnlineNow(): boolean {
  const browserOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  return browserOnline && !lastRequestFailed;
}

export function subscribeNetwork(listener: Listener): () => void {
  const online = () => {
    // The browser says the connection is back: let the next request decide again.
    lastRequestFailed = false;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('online', online);
  window.addEventListener('offline', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('online', online);
    window.removeEventListener('offline', listener);
  };
}
