import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { describe, expect, it } from 'vitest';
import { createIdbPersister, dbName, deleteMemberData, lastMember, openMemberDb, otherMemberIds, rememberMember, shouldPersistQuery, trimClient } from '../src/lib/app/persist';

// T014 (feature 011, research R4, data-model.md §4): what the phone keeps, and for whom.
const ok = (queryKey: unknown[], extra: Record<string, unknown> = {}) => ({ queryKey, state: { status: 'success', dataUpdatedAt: 0, data: null, ...extra } });

describe('shouldPersistQuery', () => {
  it('keeps the allowlist of successful queries', () => {
    for (const key of [
      ['inbox', 'conversations', { view: 'live' }],
      ['inbox', 'conversation', 'c1'],
      ['inbox', 'items', 'c1'],
      ['inbox', 'unread'],
      ['me'],
      ['templates', { status: 'APPROVED' }],
      ['canned-messages'],
      ['contact', 'k1'],
      ['app-summary', 'today'],
    ]) {
      expect(shouldPersistQuery(ok(key)), JSON.stringify(key)).toBe(true);
    }
  });

  it('leaves out failed queries and everything else', () => {
    expect(shouldPersistQuery({ queryKey: ['inbox', 'items', 'c1'], state: { status: 'error' } })).toBe(false);
    expect(shouldPersistQuery({ queryKey: ['me'], state: { status: 'pending' } })).toBe(false);
    for (const key of [['campaigns', {}], ['push-devices'], ['inbox', 'team'], ['notifications'], ['media-library']]) {
      expect(shouldPersistQuery(ok(key)), JSON.stringify(key)).toBe(false);
    }
  });
});

describe('trimClient', () => {
  const page = (n: number) => ({ items: Array.from({ length: n }, (_, i) => ({ id: i })), nextBefore: 'x' });
  const client = (queries: unknown[]): PersistedClient => ({
    timestamp: 1,
    buster: 'b',
    clientState: { mutations: [{ any: 'mutation' }] as never, queries: queries as never },
  });

  it('keeps the 20 most recently loaded chats with their details, and drops mutations', () => {
    const chats = Array.from({ length: 25 }, (_, i) => [ok(['inbox', 'items', `c${i}`], { dataUpdatedAt: i }), ok(['inbox', 'conversation', `c${i}`])]).flat();
    const trimmed = trimClient(client([ok(['me']), ...chats]));
    const keys = trimmed.clientState.queries.map((q) => q.queryKey.join('/'));
    expect(keys).toContain('me');
    expect(keys.filter((k) => k.startsWith('inbox/items'))).toHaveLength(20);
    expect(keys.filter((k) => k.startsWith('inbox/conversation/'))).toHaveLength(20);
    expect(keys).toContain('inbox/items/c24');
    expect(keys).not.toContain('inbox/items/c4');
    expect(keys).not.toContain('inbox/conversation/c4');
    expect(trimmed.clientState.mutations).toEqual([]);
  });

  it('keeps whole pages until about 50 messages, and the first page of chat lists', () => {
    const items = ok(['inbox', 'items', 'c1'], { data: { pages: [page(30), page(30), page(30)], pageParams: ['', 'a', 'b'] } });
    const lists = ok(['inbox', 'conversations', {}], { data: { pages: [page(30), page(30)], pageParams: ['', 'n'] } });
    const trimmed = trimClient(client([items, lists]));
    const [kept, list] = trimmed.clientState.queries as unknown as Array<{ state: { data: { pages: unknown[]; pageParams: unknown[] } } }>;
    expect(kept?.state.data.pages).toHaveLength(2);
    expect(kept?.state.data.pageParams).toEqual(['', 'a']);
    expect(list?.state.data.pages).toHaveLength(1);
  });
});

describe('member data', () => {
  it('never opens a deleted member database again, so a late save after signing out writes nothing', async () => {
    rememberMember('member-gone');
    await deleteMemberData('member-gone');
    expect(lastMember()).toBeNull();
    await expect(openMemberDb('member-gone')).rejects.toThrow('signed out');
    // The persister swallows it: a throttled save on its way does not break the sign-out.
    await expect(createIdbPersister('member-gone').persistClient({ timestamp: 0, buster: 'v', clientState: { queries: [], mutations: [] } })).resolves.toBeUndefined();
  });

  it('names one database per member', () => {
    expect(dbName('u1')).toBe('wbm-app-u1');
  });

  it('finds every other member whose data must go', () => {
    expect(otherMemberIds(['wbm-app-u1', 'wbm-app-u2', 'other-db'], 'u2', null)).toEqual(['u1']);
    expect(otherMemberIds([], 'u2', 'u1')).toEqual(['u1']);
    expect(otherMemberIds(['wbm-app-u2'], 'u2', 'u2')).toEqual([]);
  });

  it('remembers the last member on this phone', () => {
    rememberMember('u9');
    expect(lastMember()).toBe('u9');
  });
});
