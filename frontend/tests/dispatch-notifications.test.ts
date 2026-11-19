import assert from 'node:assert/strict';
import test from 'node:test';
import { notifyAssignment } from '../src/pages/technicians/api/dispatch-notifications.ts';

test('notification cannot report success without a backend integration', async () => {
  for (const channel of ['PUSH', 'SMS', 'ZALO'] as const) {
    await assert.rejects(
      notifyAssignment({ appointmentId: '74', channels: [channel] }),
      /Chưa có thông báo nào được gửi/,
    );
  }
});
