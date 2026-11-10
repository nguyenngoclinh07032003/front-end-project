import assert from 'node:assert/strict';
import test from 'node:test';
import { createHttpClient } from '../src/lib/http-client';

// The fetch adapter builds a real Request, but the fetch implementation stays
// offline: inspect headers and decoded bodies without sending user data anywhere.
function offlineClient(inspect: (request: Request) => Promise<void>) {
  const client = createHttpClient('https://offline.invalid/api/v1');
  client.defaults.adapter = 'fetch';
  client.defaults.env = {
    ...client.defaults.env,
    fetch: async (request: Request) => {
      await inspect(request);
      return new Response('{}', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  };
  return client;
}

for (const method of ['post', 'patch'] as const) {
  test(`${method}: JSON remains JSON`, async () => {
    const client = offlineClient(async (request) => {
      assert.match(request.headers.get('content-type')!, /application\/json/);
      assert.deepEqual(await request.json(), { is_active: false });
      assert.equal(request.credentials, 'include');
    });
    await client[method]('/services/1', { is_active: false });
  });

  test(`${method}: multipart preserves metadata and multiple file contents`, async () => {
    const client = offlineClient(async (request) => {
      assert.match(
        request.headers.get('content-type')!,
        /^multipart\/form-data; boundary=/,
      );
      assert.equal(request.credentials, 'include');
      const body = await request.formData();
      assert.deepEqual(JSON.parse(String(body.get('data'))), {
        service_name: 'Fixture',
      });
      const files = body.getAll('files') as File[];
      assert.equal(files.length, 2);
      assert.equal(files[0].name, 'a.png');
      assert.equal(await files[0].text(), 'first-file');
      assert.equal(await files[1].text(), 'second-file');
    });
    const body = new FormData();
    body.append('data', JSON.stringify({ service_name: 'Fixture' }));
    body.append(
      'files',
      new File(['first-file'], 'a.png', { type: 'image/png' }),
    );
    body.append(
      'files',
      new File(['second-file'], 'b.png', { type: 'image/png' }),
    );
    await client[method]('/services/1', body, {
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

test('Excel import preserves binary file and field name', async () => {
  const content = new Uint8Array([0, 255, 80, 75, 3, 4]);
  const client = offlineClient(async (request) => {
    assert.match(
      request.headers.get('content-type')!,
      /^multipart\/form-data; boundary=/,
    );
    const body = await request.formData();
    const file = body.get('file') as File;
    assert.equal(file.name, 'fixture.xlsx');
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), content);
    assert.equal(body.has('files'), false);
  });
  const body = new FormData();
  body.append('file', new File([content], 'fixture.xlsx'));
  await client.post('/services/import', body);
});

test('transport retains timeout and credentials policy', () => {
  const client = createHttpClient('/api/v1');
  assert.equal(client.defaults.baseURL, '/api/v1');
  assert.equal(client.defaults.timeout, 30000);
  assert.equal(client.defaults.withCredentials, true);
});
