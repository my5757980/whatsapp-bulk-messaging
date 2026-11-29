import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { APP_CACHE_CHATS, APP_CACHE_ITEMS } from '@wbm/shared';

// Feature 011 (research R4, data-model.md §4): what the phone keeps for offline reading, in one
// IndexedDB database per member (`wbm-app-<userId>`), deleted on sign-out and when a different member
// signs in. Only an allowlist of successful queries is kept; nothing is sent anywhere.

export const DB_PREFIX = 'wbm-app-';
export const STORE_QUERIES = 'query-cache';
export const STORE_DRAFTS = 'drafts';
const DB_VERSION = 1;
const CLIENT_KEY = 'client';
const MEMBER_KEY = 'wbm-app-user';

export const dbName = (userId: string) => `${DB_PREFIX}${userId}`;

interface QueryLike {
  queryKey: readonly unknown[];
  state: { status: string; dataUpdatedAt?: number; data?: unknown };
}

const PERSISTED_ROOTS = new Set(['me', 'templates', 'canned-messages', 'contact', 'app-summary', 'tags']);
const PERSISTED_INBOX = new Set(['conversations', 'conversation', 'items', 'unread', 'numbers']);

/** The allowlist: chat lists, opened chats, saved replies, templates, opened contacts and the summary. */
export function shouldPersistQuery(query: QueryLike): boolean {
  if (query.state.status !== 'success') return false;
  const [root, second] = query.queryKey;
  if (root === 'inbox') return typeof second === 'string' && PERSISTED_INBOX.has(second);
  return typeof root === 'string' && PERSISTED_ROOTS.has(root);
}

const isInbox = (query: QueryLike, kind: string) => query.queryKey[0] === 'inbox' && query.queryKey[1] === kind;

/** Keeps whole pages, newest first, until `limit` items are kept (cursors stay right). */
function trimPages<Q extends QueryLike>(query: Q, limit: number): Q {
  const data = query.state.data as { pages?: Array<{ items?: unknown[] }>; pageParams?: unknown[] } | undefined;
  if (!data?.pages || data.pages.length <= 1) return query;
  const pages: unknown[] = [];
  const pageParams: unknown[] = [];
  let count = 0;
  for (let i = 0; i < data.pages.length && count < limit; i++) {
    pages.push(data.pages[i]);
    pageParams.push(data.pageParams?.[i]);
    count += data.pages[i]?.items?.length ?? 0;
  }
  return { ...query, state: { ...query.state, data: { ...data, pages, pageParams } } };
}

/** The last 20 opened chats (by when their messages loaded), each with about its last 50 messages. */
export function trimClient(client: PersistedClient): PersistedClient {
  const queries = client.clientState.queries as unknown as Array<QueryLike>;
  const newestFirst = (kind: string) =>
    queries.filter((q) => isInbox(q, kind)).sort((a, b) => (b.state.dataUpdatedAt ?? 0) - (a.state.dataUpdatedAt ?? 0));
  const keptChats = new Set(newestFirst('items').slice(0, APP_CACHE_CHATS).map((q) => String(q.queryKey[2])));
  const kept = queries
    .filter((q) => !(isInbox(q, 'items') || isInbox(q, 'conversation')) || keptChats.has(String(q.queryKey[2])))
    .map((q) => (isInbox(q, 'items') ? trimPages(q, APP_CACHE_ITEMS) : isInbox(q, 'conversations') ? trimPages(q, 1) : q));
  return { ...client, clientState: { ...client.clientState, mutations: [], queries: kept as unknown as PersistedClient['clientState']['queries'] } };
}

const connections = new Map<string, Promise<IDBDatabase>>();
/**
 * Members whose data this page deleted (signing out, or another member signing in). Their database is
 * never opened again here, so a cache save or draft still on its way cannot create it again (FR-020).
 */
const deletedMembers = new Set<string>();

export function openMemberDb(userId: string): Promise<IDBDatabase> {
  if (deletedMembers.has(userId)) return Promise.reject(new Error('This member signed out on this phone'));
  let pending = connections.get(userId);
  if (!pending) {
    pending = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName(userId), DB_VERSION);
      request.onupgradeneeded = () => {
        for (const store of [STORE_QUERIES, STORE_DRAFTS]) {
          if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store);
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        // Signing out in another tab deletes the database: let go of it.
        db.onversionchange = () => {
          db.close();
          connections.delete(userId);
        };
        resolve(db);
      };
      request.onerror = () => {
        connections.delete(userId);
        reject(request.error ?? new Error('IndexedDB is not available'));
      };
    });
    connections.set(userId, pending);
  }
  return pending;
}

export async function idbRequest<T>(userId: string, store: string, mode: IDBTransactionMode, run: (objects: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openMemberDb(userId);
  return new Promise<T>((resolve, reject) => {
    const request = run(db.transaction(store, mode).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

/** The persister for @tanstack/react-query-persist-client; storage failures never break the app. */
export function createIdbPersister(userId: string): Persister {
  return {
    persistClient: async (client) => {
      await idbRequest(userId, STORE_QUERIES, 'readwrite', (objects) => objects.put(trimClient(client), CLIENT_KEY)).catch(() => undefined);
    },
    restoreClient: async () => {
      const stored = await idbRequest<PersistedClient | undefined>(userId, STORE_QUERIES, 'readonly', (objects) => objects.get(CLIENT_KEY)).catch(() => undefined);
      return stored ?? undefined;
    },
    removeClient: async () => {
      await idbRequest(userId, STORE_QUERIES, 'readwrite', (objects) => objects.delete(CLIENT_KEY)).catch(() => undefined);
    },
  };
}

export function rememberMember(userId: string): void {
  try {
    window.localStorage.setItem(MEMBER_KEY, userId);
  } catch {
    // Private mode: the app still opens, only without the last member's data first.
  }
}

export function lastMember(): string | null {
  try {
    return window.localStorage.getItem(MEMBER_KEY);
  } catch {
    return null;
  }
}

function forgetMember(): void {
  try {
    window.localStorage.removeItem(MEMBER_KEY);
  } catch {
    // Nothing to forget.
  }
}

/** Deletes a member's phone data: cached chats and drafts. */
export async function deleteMemberData(userId: string): Promise<void> {
  deletedMembers.add(userId);
  const pending = connections.get(userId);
  connections.delete(userId);
  if (pending) (await pending.catch(() => null))?.close();
  await new Promise<void>((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(dbName(userId));
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      // Another tab still holds it; it closes on versionchange and the deletion finishes then.
      request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
  if (lastMember() === userId) forgetMember();
}

/** The members whose data must go when `keepUserId` signs in on this phone. */
export function otherMemberIds(databaseNames: string[], keepUserId: string, last: string | null): string[] {
  const ids = new Set(databaseNames.filter((name) => name.startsWith(DB_PREFIX)).map((name) => name.slice(DB_PREFIX.length)));
  if (last) ids.add(last);
  ids.delete(keepUserId);
  return [...ids];
}

export async function deleteOtherMembersData(keepUserId: string): Promise<void> {
  let names: string[] = [];
  try {
    if (typeof indexedDB.databases === 'function') names = (await indexedDB.databases()).map((db) => db.name ?? '');
  } catch {
    // Older browsers: the last member is still known from localStorage.
  }
  await Promise.all(otherMemberIds(names, keepUserId, lastMember()).map(deleteMemberData));
}
