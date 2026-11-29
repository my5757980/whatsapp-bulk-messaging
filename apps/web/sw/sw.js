/* The platform's service worker (features 002 and 011; specs/011-mobile-app/contracts/service-worker.md).
 * - Feature 002: shows live chat push alerts and opens the chat when one is tapped.
 * - Feature 011: keeps the phone app's shell (/m) and the build's static files, so the installed app
 *   opens at once and stays readable offline. API answers are never cached; the worker holds no
 *   personal data.
 * public/sw.js is written from this file by scripts/build-sw.mjs with the build version inside, so
 * every release changes the worker's bytes and browsers install the new one. */

const VERSION = '__WBM_VERSION__';
const DEV = '__WBM_DEV__' === 'true';
const SHELL_CACHE = `wbm-shell-${VERSION}`;
const STATIC_CACHE = `wbm-static-${VERSION}`;
const SHELL_URL = '/m';
const OFFLINE_URL = '/m/offline';
const STATIC_PATH = /^\/(?:_next\/static\/|app-icon\/)/;

const isShellPath = (pathname) => pathname === SHELL_URL || pathname.startsWith(`${SHELL_URL}/`);
const cacheable = (response) => response.ok && !response.redirected;

/** The /_next/static files a page's HTML references (scripts, styles and preloads). */
function staticUrlsIn(html) {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"#]+)"/g)) urls.add(match[1].replace(/&amp;/g, '&'));
  return [...urls];
}

/** The cached page for a path under /m, else the cached shell. */
async function cachedShell(cache, pathname) {
  return (await cache.match(pathname, { ignoreSearch: true })) ?? (await cache.match(SHELL_URL, { ignoreSearch: true }));
}

async function rememberShell(cache, pathname, response) {
  await cache.put(pathname, response.clone());
  if (!(await cache.match(SHELL_URL, { ignoreSearch: true }))) await cache.put(SHELL_URL, response.clone());
}

async function offlineAnswer(cache) {
  return (await cache.match(OFFLINE_URL)) ?? new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

/** Production navigations under /m: the cached shell first, so the app opens at once on any connection. */
async function shellFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const pathname = new URL(request.url).pathname;
  const cached = await cachedShell(cache, pathname);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (cacheable(response)) await rememberShell(cache, pathname, response);
    return response;
  } catch {
    return offlineAnswer(cache);
  }
}

/**
 * Development: the network first, so nobody runs stale code; the cache only offline. The newest
 * screen is also the offline shell for every /m path: development builds load files the page asks
 * for at run time, and only that screen's files are sure to have come through this worker.
 */
async function networkFirst(request, cacheName, navigation) {
  const cache = await caches.open(cacheName);
  const pathname = new URL(request.url).pathname;
  try {
    const response = await fetch(request);
    if (cacheable(response)) {
      if (navigation) {
        await cache.put(pathname, response.clone());
        if (pathname !== OFFLINE_URL) await cache.put(SHELL_URL, response.clone());
      } else {
        await cache.put(request, response.clone());
      }
    }
    return response;
  } catch (error) {
    const cached = navigation ? await cachedShell(cache, pathname) : ((await cache.match(request)) ?? (await cache.match(request, { ignoreSearch: true })));
    if (cached) return cached;
    if (navigation) return offlineAnswer(cache);
    throw error;
  }
}

/** Static build files have hashed names and never change. */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (cacheable(response)) await cache.put(request, response.clone());
  return response;
}

self.addEventListener('install', (event) => {
  // Best effort: a failed precache never stops alerts from working; pages are then cached on use.
  event.waitUntil(
    (async () => {
      try {
        const shell = await caches.open(SHELL_CACHE);
        const page = await fetch(SHELL_URL, { credentials: 'same-origin', cache: 'reload' });
        if (!cacheable(page)) return;
        const html = await page.clone().text();
        await shell.put(SHELL_URL, page);
        const offline = await fetch(OFFLINE_URL, { credentials: 'same-origin', cache: 'reload' }).catch(() => null);
        if (offline && cacheable(offline)) await shell.put(OFFLINE_URL, offline);
        const statics = await caches.open(STATIC_CACHE);
        await Promise.all(
          staticUrlsIn(html).map(async (url) => {
            try {
              const response = await fetch(url);
              if (cacheable(response)) await statics.put(url, response);
            } catch {
              // Cached the first time the app uses it.
            }
          }),
        );
      } catch {
        // Offline while installing: the shell is cached the next time it is opened online.
      }
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, STATIC_CACHE]);
      for (const key of await caches.keys()) if (key.startsWith('wbm-') && !keep.has(key)) await caches.delete(key);
      await self.clients.claim();
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) client.postMessage({ type: 'UPDATED', version: VERSION });
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && isShellPath(url.pathname)) {
    event.respondWith(DEV ? networkFirst(request, SHELL_CACHE, true) : shellFirst(request));
  } else if (STATIC_PATH.test(url.pathname)) {
    event.respondWith(DEV ? networkFirst(request, STATIC_CACHE, false) : cacheFirst(request));
  }
  // Everything else (the API, sign-in, the desktop pages) goes to the network untouched.
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'VERSION?' && event.source) event.source.postMessage({ type: 'VERSION', version: VERSION });
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* Live chat alerts (feature 002, T088; feature 011, contracts/service-worker.md §3–§4). The payload is
 * { title, body, url, tag, kind }: the url is the phone app's chat for app devices and the dashboard's
 * for browsers; a newer alert for the same chat replaces the older one (same tag). */

/** Same-origin paths only; anything else opens live chat. */
function safeTarget(value) {
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
    try {
      const url = new URL(value, self.location.origin);
      if (url.origin === self.location.origin) return `${url.pathname}${url.search}`;
    } catch {
      // Not a URL.
    }
  }
  return '/inbox';
}

/** The part of the platform a path belongs to: the phone app or the dashboard. */
const appPart = (pathname) => isShellPath(pathname);

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  if (!data || typeof data !== 'object') data = {};
  event.waitUntil(
    self.registration.showNotification(typeof data.title === 'string' && data.title ? data.title : 'Live chat', {
      body: typeof data.body === 'string' ? data.body : '',
      tag: typeof data.tag === 'string' ? data.tag : undefined,
      data: { url: safeTarget(data.url), kind: typeof data.kind === 'string' ? data.kind : null },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = safeTarget(event.notification.data && event.notification.data.url);
  const target = new URL(path, self.location.origin).href;
  const forApp = appPart(new URL(target).pathname);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const sameOrigin = windows.filter((client) => new URL(client.url).origin === self.location.origin);
      // Prefer a window on the same part: the phone app for app alerts, live chat for browser alerts.
      const samePart = sameOrigin.find((client) => {
        const pathname = new URL(client.url).pathname;
        return forApp ? appPart(pathname) : pathname.startsWith('/inbox');
      });
      const tab = samePart ?? sameOrigin[0];
      if (tab) {
        try {
          const focused = await tab.focus();
          await (focused ?? tab).navigate(target);
          return;
        } catch {
          // An uncontrolled tab cannot be navigated from here; open the chat in a new one.
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
