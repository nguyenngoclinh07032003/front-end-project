import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import { AxiosError, CanceledError } from 'axios';
import {
  fetchTechnicianSpecialties,
  parseTechnicianSpecialties,
} from '../src/pages/users/api/technician-specialties-client';

const items = [{ category_id: 12, category_name: 'Fixture' }];
for (const [name, wrap] of [
  ['direct array', (value: unknown) => value],
  ['direct object', (value: unknown) => ({ specialties: value })],
  ['envelope array', (value: unknown) => ({ data: value })],
  ['envelope object', (value: unknown) => ({ data: { specialties: value } })],
] as const) {
  test(`${name}: server empty stays empty`, () => {
    assert.deepEqual(parseTechnicianSpecialties(wrap([])), []);
  });
  test(`${name}: IDs normalize and server names are retained`, () => {
    assert.deepEqual(parseTechnicianSpecialties(wrap(items)), [
      { category_id: '12', category_name: 'Fixture' },
    ]);
  });
}

for (const raw of [
  undefined,
  null,
  {},
  { data: {} },
  { data: null },
  { specialties: 'bad' },
  [{ category_name: 'missing ID' }],
  [{ category_id: '' }],
  [{ category_id: -1 }],
  [{ category_id: 'cat_demo' }],
  [{ category_id: 1.5 }],
  [{ category_id: Number.MAX_SAFE_INTEGER + 1 }],
]) {
  test(`malformed response is rejected: ${JSON.stringify(raw)}`, () => {
    assert.throws(() => parseTechnicianSpecialties(raw));
  });
}

for (const error of [
  new AxiosError('offline', 'ERR_NETWORK'),
  new AxiosError('timeout', 'ECONNABORTED'),
  new CanceledError('cancelled'),
  Object.assign(new Error('forbidden'), { response: { status: 403 } }),
  Object.assign(new Error('unavailable'), { response: { status: 503 } }),
]) {
  test(`HTTP error remains a rejected promise: ${error.message}`, async () => {
    const get = async <T>(): Promise<T> => {
      throw error;
    };
    await assert.rejects(
      fetchTechnicianSpecialties(get, '4'),
      (received) => received === error,
    );
  });
}

test('endpoint and AbortSignal reach transport', async () => {
  const controller = new AbortController();
  const get: Parameters<typeof fetchTechnicianSpecialties>[0] = async <T>(
    url: string,
    config,
  ) => {
    assert.equal(url, '/admin/technicians/4/specialties');
    assert.equal(config?.signal, controller.signal);
    return { data: { specialties: items } } as T;
  };
  assert.deepEqual(
    await fetchTechnicianSpecialties(get, 4, controller.signal),
    [{ category_id: '12', category_name: 'Fixture' }],
  );
});

test('Query cache distinguishes failed fetch from successful empty data', async () => {
  const client = new QueryClient();
  const key = ['users', 'specialties', '4'];
  const get = async <T>(): Promise<T> => {
    throw new Error('offline');
  };
  try {
    await assert.rejects(
      client.fetchQuery({
        queryKey: key,
        queryFn: () => fetchTechnicianSpecialties(get, '4'),
        retry: false,
      }),
    );
    assert.equal(client.getQueryState(key)?.status, 'error');
    assert.equal(client.getQueryData(key), undefined);
    await client.fetchQuery({
      queryKey: key,
      queryFn: async () => parseTechnicianSpecialties({ specialties: [] }),
      retry: false,
    });
    assert.equal(client.getQueryState(key)?.status, 'success');
    assert.deepEqual(client.getQueryData(key), []);
  } finally {
    client.clear();
  }
});
