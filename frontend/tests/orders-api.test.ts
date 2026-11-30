import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import { AxiosError, CanceledError } from 'axios';
import { createOfficeOrdersApi } from '../src/pages/orders/api/orders-api-client';
import type {
  CreateHotlineRequestPayload,
  OfficeRequestItem,
} from '../src/pages/orders/types/order.types';

type OrdersApi = ReturnType<typeof createOfficeOrdersApi>;
const hotline: CreateHotlineRequestPayload = {
  new_address: {
    address_text: 'Fixture',
    contact_name: 'Fixture',
    contact_phone: '0900000000',
  },
  preferred_time: '2026-11-16T02:00:00Z',
  items: [{ service_id: 1, qty: 1 }],
};
const calls: [string, (api: OrdersApi) => Promise<unknown>][] = [
  ['list', (api) => api.list()],
  ['detail', (api) => api.detail('1')],
  ['create hotline', (api) => api.createHotline(hotline)],
  ['cancel', (api) => api.cancel('1', { reason: 'Fixture reason' })],
  ['candidates', (api) => api.candidates('1')],
  ['assign', (api) => api.assign('1', '2')],
  ['payment', (api) => api.confirmPayment('1', { method: 'CASH' })],
  ['acceptance', (api) => api.acceptance('1', { decision: 'APPROVED' })],
  [
    'rework',
    (api) => api.createRework('1', { preferred_time: hotline.preferred_time }),
  ],
  [
    'warranty',
    (api) =>
      api.warrantyDecision('1', {
        decision: 'REJECTED',
        note: 'Fixture reason',
      }),
  ],
  ['list warranties', (api) => api.listWarranties()],
  ['receipt', (api) => api.getUploadUrl('1')],
];

const failures = [
  ['network', new AxiosError('Network Error', 'ERR_NETWORK')],
  ['timeout', new AxiosError('timeout', 'ECONNABORTED')],
  ['cancelled', new CanceledError('aborted')],
  [
    'forbidden',
    Object.assign(new Error('Forbidden'), { response: { status: 403 } }),
  ],
  [
    'server',
    Object.assign(new Error('Unavailable'), { response: { status: 503 } }),
  ],
] as const;

for (const [failureName, error] of failures) {
  for (const [name, call] of calls) {
    test(`${name}: ${failureName} rejects original error without mock data or storage`, async () => {
      let attempts = 0;
      const reject = async <T>(): Promise<T> => {
        attempts++;
        throw error;
      };
      const api = createOfficeOrdersApi({ get: reject, post: reject });
      await assert.rejects(call(api), (received) => received === error);
      assert.equal(attempts, 1);
    });
  }
}

for (const raw of [
  undefined,
  {},
  { attachment: {} },
  { attachment: { image_url: '' } },
]) {
  test(`receipt rejects malformed response ${JSON.stringify(raw)}`, async () => {
    const respond = async <T>(): Promise<T> => raw as T;
    const api = createOfficeOrdersApi({ get: respond, post: respond });
    await assert.rejects(api.getUploadUrl('1'), /biên lai hợp lệ/);
  });
}

test('receipt returns only the server URL in either supported representation', async () => {
  for (const raw of [
    { attachment: { image_url: '/uploads/fixture.png' } },
    { image_url: '/uploads/fixture.png' },
  ]) {
    const respond = async <T>(): Promise<T> => raw as T;
    const api = createOfficeOrdersApi({ get: respond, post: respond });
    assert.equal(await api.getUploadUrl('1'), '/uploads/fixture.png');
  }
});

test('successful payment returns server status and preserves payload', async () => {
  const expected = { request_status: 'SERVER_CONFIRMED_STATUS' };
  const payload = { method: 'CASH' as const, note: 'fixture' };
  const api = createOfficeOrdersApi({
    get: async <T>() => expected as T,
    post: async <T>(url: string, body?: unknown) => {
      assert.equal(url, '/office/requests/1/payments/confirm');
      assert.deepEqual(body, payload);
      return expected as T;
    },
  });
  assert.equal(await api.confirmPayment('1', payload), expected);
});

test('detail supports existing wrapped and direct server response', async () => {
  const order = { request_id: 1, request_code: 'FIXTURE' } as OfficeRequestItem;
  for (const raw of [{ request: order }, order]) {
    const respond = async <T>(): Promise<T> => raw as T;
    const api = createOfficeOrdersApi({ get: respond, post: respond });
    assert.equal(await api.detail('1'), order);
  }
});

test('receipt query passes AbortSignal to transport', async () => {
  const controller = new AbortController();
  const api = createOfficeOrdersApi({
    get: async <T>(_url: string, config) => {
      assert.equal(config?.signal, controller.signal);
      return { image_url: '/uploads/fixture.png' } as T;
    },
    post: async <T>() => undefined as T,
  });
  await api.getUploadUrl('1', controller.signal);
});

test('TanStack records failed payment as error and never calls success handler', async () => {
  const client = new QueryClient();
  let success = false;
  let attempts = 0;
  const error = new AxiosError('timeout', 'ECONNABORTED');
  const reject = async <T>(): Promise<T> => {
    attempts++;
    throw error;
  };
  const api = createOfficeOrdersApi({ get: reject, post: reject });
  const mutation = client.getMutationCache().build(client, {
    retry: false,
    mutationFn: () => api.confirmPayment('1', { method: 'CASH' }),
    onSuccess: () => {
      success = true;
    },
  });
  try {
    await assert.rejects(
      mutation.execute(undefined),
      (received) => received === error,
    );
    assert.equal(mutation.state.status, 'error');
    assert.equal(success, false);
    assert.equal(attempts, 1);
  } finally {
    client.clear();
  }
});
