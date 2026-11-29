// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// T012/T034 (feature 011, contracts/service-worker.md): the worker source runs against fake `self`,
// `caches`, `clients` and `fetch`. Each test loads a fresh worker.
const SOURCE = readFileSync(fileURLToPath(new URL('../sw/sw.js', import.meta.url)), 'utf8');
const ORIGIN = 'https://app.test';

type Listener = (event: FakeEvent) => void;
interface FakeEvent {
  [key: string]: unknown;
  waitUntil: (promise: Promise<unknown>) => void;
  respondWith: (promise: Promise<Response> | Response) => void;
}
interface FakeRequest {
  url: string;
  method: string;
  mode: string;
}

const keyOf = (input: string | FakeRequest | Request, ignoreSearch = false) => {
  const url = new URL(typeof input === 'string' ? input : input.url, ORIGIN);
  return ignoreSearch ? `${url.origin}${url.pathname}` : url.href;
};

class FakeCache {
  readonly entries = new Map<string, Response>();
  async match(input: string | FakeRequest, options?: { ignoreSearch?: boolean }) {
    const key = keyOf(input, options?.ignoreSearch);
    for (const [stored, response] of this.entries) {
      if ((options?.ignoreSearch ? keyOf(stored, true) : stored) === key) return response.clone();
    }
    return undefined;
  }
  async put(input: string | FakeRequest, response: Response) {
    this.entries.set(keyOf(input), response);
  }
  has(path: string) {
    return this.entries.has(new URL(path, ORIGIN).href);
  }
}

class FakeCaches {
  readonly stores = new Map<string, FakeCache>();
  async open(name: string) {
    if (!this.stores.has(name)) this.stores.set(name, new FakeCache());
    return this.stores.get(name)!;
  }
  async keys() {
    return [...this.stores.keys()];
  }
  async delete(name: string) {
    return this.stores.delete(name);
  }
}

function html(statics: string[]) {
  return `<!doctype html><html><head>${statics.map((s) => `<script src="${s}"></script>`).join('')}<link rel="stylesheet" href="/_next/static/css/app.css"></head><body></body></html>`;
}

function loadWorker(options: { version?: string; dev?: boolean } = {}) {
  const listeners = new Map<string, Listener[]>();
  const windows: Array<{ url: string; postMessage: ReturnType<typeof vi.fn>; focus: ReturnType<typeof vi.fn>; navigate: ReturnType<typeof vi.fn> }> = [];
  const caches = new FakeCaches();
  const routes = new Map<string, () => Response>();
  let offline = false;
  const fetchMock = vi.fn(async (input: string | FakeRequest) => {
    if (offline) throw new TypeError('Failed to fetch');
    const route = routes.get(keyOf(input, true));
    return route ? route() : new Response('not found', { status: 404 });
  });
  const self = {
    location: new URL(`${ORIGIN}/sw.js`),
    addEventListener: (type: string, listener: Listener) => listeners.set(type, [...(listeners.get(type) ?? []), listener]),
    skipWaiting: vi.fn(async () => undefined),
    registration: { showNotification: vi.fn(async () => undefined) },
    clients: {
      claim: vi.fn(async () => undefined),
      matchAll: vi.fn(async () => windows),
      openWindow: vi.fn(async () => null),
    },
  };
  const source = SOURCE.replace("'__WBM_VERSION__'", JSON.stringify(options.version ?? 'v2')).replace("'__WBM_DEV__'", JSON.stringify(String(options.dev ?? false)));
  new Function('self', 'caches', 'fetch', source)(self, caches, fetchMock);

  async function dispatch(type: string, init: Record<string, unknown> = {}) {
    const waits: Array<Promise<unknown>> = [];
    let response: Promise<Response> | undefined;
    const event: FakeEvent = {
      ...init,
      waitUntil: (promise) => void waits.push(promise),
      respondWith: (answer) => {
        response = Promise.resolve(answer);
      },
    };
    for (const listener of listeners.get(type) ?? []) listener(event);
    await Promise.all(waits);
    return { responded: response !== undefined, response: response ? await response : undefined };
  }

  return {
    self,
    caches,
    fetchMock,
    windows,
    dispatch,
    route: (path: string, answer: () => Response) => routes.set(keyOf(path, true), answer),
    goOffline: () => {
      offline = true;
    },
    navigate: (path: string) => dispatch('fetch', { request: { url: `${ORIGIN}${path}`, method: 'GET', mode: 'navigate' } satisfies FakeRequest }),
    get: (url: string) => dispatch('fetch', { request: { url: url.startsWith('http') ? url : `${ORIGIN}${url}`, method: 'GET', mode: 'cors' } satisfies FakeRequest }),
  };
}

describe('service worker: install and activate', () => {
  let worker: ReturnType<typeof loadWorker>;
  beforeEach(() => {
    worker = loadWorker({ version: 'v2' });
    worker.route('/m', () => new Response(html(['/_next/static/chunks/main-abc.js', '/_next/static/chunks/app/m-def.js?v=1&amp;x=2'])));
    worker.route('/m/offline', () => new Response('<p>You are offline</p>'));
    worker.route('/_next/static/chunks/main-abc.js', () => new Response('main'));
    worker.route('/_next/static/chunks/app/m-def.js', () => new Response('screen'));
    worker.route('/_next/static/css/app.css', () => new Response('css'));
  });

  it('caches the shell, the offline page and the files the shell references, without taking over', async () => {
    await worker.dispatch('install');
    const shell = worker.caches.stores.get('wbm-shell-v2')!;
    const statics = worker.caches.stores.get('wbm-static-v2')!;
    expect(shell.has('/m')).toBe(true);
    expect(shell.has('/m/offline')).toBe(true);
    expect(statics.has('/_next/static/chunks/main-abc.js')).toBe(true);
    expect(statics.has('/_next/static/chunks/app/m-def.js?v=1&x=2')).toBe(true);
    expect(statics.has('/_next/static/css/app.css')).toBe(true);
    expect(worker.self.skipWaiting).not.toHaveBeenCalled();
  });

  it('still installs when offline, so alerts keep working', async () => {
    worker.goOffline();
    await expect(worker.dispatch('install')).resolves.toBeDefined();
    expect(worker.caches.stores.get('wbm-shell-v2')?.has('/m')).toBeFalsy();
  });

  it('deletes the caches of other versions, keeps the rest, claims the windows and says it was updated', async () => {
    for (const name of ['wbm-shell-v1', 'wbm-static-v1', 'wbm-shell-v2', 'other-cache']) await worker.caches.open(name);
    const page = { url: `${ORIGIN}/m`, postMessage: vi.fn(), focus: vi.fn(), navigate: vi.fn() };
    worker.windows.push(page);
    await worker.dispatch('activate');
    expect(await worker.caches.keys()).toEqual(['wbm-shell-v2', 'other-cache']);
    expect(worker.self.clients.claim).toHaveBeenCalled();
    expect(page.postMessage).toHaveBeenCalledWith({ type: 'UPDATED', version: 'v2' });
  });
});

describe('service worker: requests', () => {
  it('opens any /m screen from the cached shell without waiting for the network', async () => {
    const worker = loadWorker();
    await (await worker.caches.open('wbm-shell-v2')).put('/m', new Response('shell'));
    const { responded, response } = await worker.navigate('/m/chats/0190');
    expect(responded).toBe(true);
    expect(await response!.text()).toBe('shell');
    expect(worker.fetchMock).not.toHaveBeenCalled();
  });

  it('fetches and keeps the shell when it is not cached yet, and answers the offline page when it cannot', async () => {
    const worker = loadWorker();
    worker.route('/m/chats/0190', () => new Response('fresh'));
    expect(await (await worker.navigate('/m/chats/0190')).response!.text()).toBe('fresh');
    const shell = worker.caches.stores.get('wbm-shell-v2')!;
    expect(shell.has('/m/chats/0190')).toBe(true);
    expect(shell.has('/m')).toBe(true);

    const cold = loadWorker();
    await (await cold.caches.open('wbm-shell-v2')).put('/m/offline', new Response('offline page'));
    cold.goOffline();
    expect(await (await cold.navigate('/m/results')).response!.text()).toBe('offline page');
  });

  it('serves static build files from the cache first', async () => {
    const worker = loadWorker();
    worker.route('/_next/static/chunks/a.js', () => new Response('a'));
    expect(await (await worker.get('/_next/static/chunks/a.js')).response!.text()).toBe('a');
    expect(await (await worker.get('/_next/static/chunks/a.js')).response!.text()).toBe('a');
    expect(worker.fetchMock).toHaveBeenCalledTimes(1);
    worker.route('/app-icon/192', () => new Response('icon'));
    expect((await worker.get('/app-icon/192')).responded).toBe(true);
  });

  it('in development goes to the network first and uses the cache only offline', async () => {
    const worker = loadWorker({ dev: true });
    let body = 'first';
    worker.route('/m', () => new Response(`shell ${body}`));
    worker.route('/_next/static/chunks/a.js', () => new Response(`code ${body}`));
    await worker.navigate('/m');
    await worker.get('/_next/static/chunks/a.js');
    body = 'second';
    expect(await (await worker.navigate('/m')).response!.text()).toBe('shell second');
    expect(await (await worker.get('/_next/static/chunks/a.js')).response!.text()).toBe('code second');
    // The newest screen (not the offline page) is the offline shell for every /m path.
    worker.route('/m/chats', () => new Response('chats screen'));
    await worker.navigate('/m/chats');
    worker.route('/m/offline', () => new Response('offline page'));
    await worker.navigate('/m/offline');
    worker.goOffline();
    expect(await (await worker.navigate('/m/chats/1')).response!.text()).toBe('chats screen');
    expect(await (await worker.navigate('/m/chats')).response!.text()).toBe('chats screen');
    expect(await (await worker.get('/_next/static/chunks/a.js')).response!.text()).toBe('code second');
    // Development file names carry changing queries; offline, the same file without them is used.
    expect(await (await worker.get('/_next/static/chunks/a.js?v=2')).response!.text()).toBe('code second');
  });

  it('never touches the API, sign-in, desktop pages, other methods or other origins', async () => {
    const worker = loadWorker();
    expect((await worker.get('/api/inbox/conversations')).responded).toBe(false);
    expect((await worker.navigate('/login')).responded).toBe(false);
    expect((await worker.navigate('/inbox')).responded).toBe(false);
    expect((await worker.navigate('/mobile-not-the-app')).responded).toBe(false);
    expect((await worker.get('https://cdn.example.com/_next/static/x.js')).responded).toBe(false);
    const post = await worker.dispatch('fetch', { request: { url: `${ORIGIN}/m`, method: 'POST', mode: 'navigate' } });
    expect(post.responded).toBe(false);
    expect(worker.fetchMock).not.toHaveBeenCalled();
  });
});

describe('service worker: messages', () => {
  it('tells a page its version and takes over when asked', async () => {
    const worker = loadWorker({ version: 'v7' });
    const source = { postMessage: vi.fn() };
    await worker.dispatch('message', { data: { type: 'VERSION?' }, source });
    expect(source.postMessage).toHaveBeenCalledWith({ type: 'VERSION', version: 'v7' });
    await worker.dispatch('message', { data: { type: 'SKIP_WAITING' }, source });
    expect(worker.self.skipWaiting).toHaveBeenCalled();
    await worker.dispatch('message', { data: 'junk', source });
  });
});

describe('service worker: alerts (feature 002, extended by 011)', () => {
  const pushEvent = (payload: unknown) => ({ data: { json: () => payload, text: () => String(payload) } });

  it('shows the alert with its text and tag, and keeps the target and the kind', async () => {
    const worker = loadWorker();
    await worker.dispatch('push', pushEvent({ title: 'Sara', body: 'Hi', url: '/m/chats/c1', tag: 'chat-c1', kind: 'my_chat_message' }));
    expect(worker.self.registration.showNotification).toHaveBeenCalledWith('Sara', { body: 'Hi', tag: 'chat-c1', data: { url: '/m/chats/c1', kind: 'my_chat_message' } });
  });

  it('opens live chat for anything that is not a path on this site', async () => {
    const worker = loadWorker();
    for (const url of ['https://evil.example/x', '//evil.example/x', 42, undefined]) {
      await worker.dispatch('push', pushEvent({ title: 'T', url }));
    }
    const calls = worker.self.registration.showNotification.mock.calls as unknown as Array<[string, { data: { url: string } }]>;
    expect(calls.map(([, options]) => options.data.url)).toEqual(['/inbox', '/inbox', '/inbox', '/inbox']);
    const broken = { data: { json: () => JSON.parse('not json'), text: () => 'plain text' } };
    await worker.dispatch('push', broken);
    expect(calls.at(-1)?.[0]).toBe('Live chat');
  });

  const clickEvent = (url: unknown) => ({ notification: { close: vi.fn(), data: { url } } });
  const windowAt = (path: string) => ({ url: `${ORIGIN}${path}`, postMessage: vi.fn(), focus: vi.fn(async () => undefined), navigate: vi.fn(async () => undefined) });

  it('moves an open phone app window to an app alert, and a live chat tab to a browser alert', async () => {
    const worker = loadWorker();
    const campaigns = windowAt('/campaigns');
    const app = windowAt('/m/chats');
    const inbox = windowAt('/inbox');
    worker.windows.push(campaigns, app, inbox);
    await worker.dispatch('notificationclick', clickEvent('/m/chats/c1'));
    expect(app.navigate).toHaveBeenCalledWith(`${ORIGIN}/m/chats/c1`);
    await worker.dispatch('notificationclick', clickEvent('/inbox?c=c1'));
    expect(inbox.navigate).toHaveBeenCalledWith(`${ORIGIN}/inbox?c=c1`);
    expect(campaigns.navigate).not.toHaveBeenCalled();
  });

  it('opens a new window when none is open, and never leaves the site', async () => {
    const worker = loadWorker();
    await worker.dispatch('notificationclick', clickEvent('/m/chats/c2'));
    expect(worker.self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/m/chats/c2`);
    await worker.dispatch('notificationclick', clickEvent('https://evil.example/'));
    expect(worker.self.clients.openWindow).toHaveBeenLastCalledWith(`${ORIGIN}/inbox`);
  });
});
