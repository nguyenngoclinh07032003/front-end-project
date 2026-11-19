import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import { selectMenuSource } from '../src/lib/menu-source';
import { MenuTreeSchema } from '../src/schemas/menu.schemas';
import { loadMenu, retryMenu } from '../src/lib/menu-loader';

test('only 404 and 501 enable the static fallback', async () => {
  for (const status of [404, 501]) {
    assert.deepEqual(await loadMenu(async () => { throw { response: { status } }; }), {
      source: 'static', reason: 'endpoint-unavailable',
    });
  }
  for (const status of [401, 403, 429, 500, 502, 503]) {
    const error = { response: { status } };
    await assert.rejects(loadMenu(async () => { throw error; }), (actual) => actual === error);
  }
  const error = new Error('network/timeout');
  await assert.rejects(loadMenu(async () => { throw error; }), (actual) => actual === error);
});

test('valid empty API response remains dynamic and schema failures reject', async () => {
  assert.deepEqual(await loadMenu(async () => []), { source: 'dynamic', items: [] });
  await assert.rejects(loadMenu(async () => [{ title: 'invalid' }]));
  const invalid = MenuTreeSchema.safeParse({});
  if (!invalid.success) assert.equal(retryMenu(0, invalid.error), false);
  assert.equal(retryMenu(0, { response: { status: 403 } }), false);
  assert.equal(retryMenu(0, new Error('network')), true);
  assert.equal(retryMenu(1, new Error('network')), false);
});

test('failed refresh preserves cached dynamic menu; next success can recover from fallback', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } } });
  const queryKey = ['menus', 'sidebar', 'recovery'];
  try {
    const fetch = (fn: () => Promise<unknown>) => client.fetchQuery({ queryKey, queryFn: () => loadMenu(fn) });
    await fetch(async () => [{ key: 'home', path: '/' }]);
    await assert.rejects(fetch(async () => { throw new Error('offline'); }));
    assert.equal(client.getQueryData<{ source: string }>(queryKey)?.source, 'dynamic');
    await fetch(async () => { throw { response: { status: 404 } }; });
    assert.equal(client.getQueryData<{ source: string }>(queryKey)?.source, 'static');
    await fetch(async () => []);
    assert.deepEqual(client.getQueryData(queryKey), { source: 'dynamic', items: [] });
  } finally { client.clear(); }
});

test('dynamic empty menu never restores static items', () => {
  const staticItems = [{ key: 'admin', path: '/admin/menus' }];
  assert.deepEqual(selectMenuSource(undefined, 'dynamic', [], staticItems), []);
  assert.deepEqual(selectMenuSource(undefined, 'static', [], staticItems), staticItems);
  assert.deepEqual(selectMenuSource([], 'dynamic', staticItems, staticItems), []);
});

test('dynamic menu preserves server ordering and nested structure', () => {
  const items = MenuTreeSchema.parse([
    { key: 'group', title: 'Quản lý', children: [{ key: 2, path: '/admin/services' }] },
    { key: 'home', path: '/' },
  ]);
  assert.equal(items[0].children?.[0].key, '2');
  assert.equal(items[1].path, '/');
  assert.equal(selectMenuSource(undefined, true, items, []), items);
});

for (const field of ['separator', 'isExternal', 'is_external', 'collapse', 'isCollapse', 'is_collapse']) {
  test(`${field}: parses true and false encodings without JavaScript truthiness`, () => {
    const output = field === 'separator' ? 'separator' : field.startsWith('isE') || field === 'is_external' ? 'isExternal' : 'collapse';
    for (const value of [false, 0, '0', 'false']) {
      assert.equal(MenuTreeSchema.parse([{ key: 'x', [field]: value }])[0][output], false);
    }
    for (const value of [true, 1, '1', 'true']) {
      assert.equal(MenuTreeSchema.parse([{ key: 'x', [field]: value }])[0][output], true);
    }
    for (const value of ['yes', '', 2, -1, {}]) {
      assert.equal(MenuTreeSchema.safeParse([{ key: 'x', [field]: value }]).success, false);
    }
  });
}

test('invalid response becomes a query error, not success with an empty menu', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const queryKey = ['menus', 'sidebar', 'test'];
  try {
    await assert.rejects(client.fetchQuery({
      queryKey,
      queryFn: async () => MenuTreeSchema.parse([{ title: 'Missing key' }]),
    }));
    assert.equal(client.getQueryState(queryKey)?.status, 'error');
    assert.equal(client.getQueryData(queryKey), undefined);
  } finally {
    client.clear();
  }
});

test('empty response is valid and malformed nested nodes are rejected', () => {
  assert.deepEqual(MenuTreeSchema.parse([]), []);
  for (const response of [null, {}, { items: [] }, [{ key: 'x', children: [{}] }]]) {
    assert.equal(MenuTreeSchema.safeParse(response).success, false);
  }
});
