import assert from 'node:assert/strict';
import test from 'node:test';
import { AxiosError } from 'axios';
import { parseApiError } from '../src/lib/api-error';

test('parseApiError: parses ACCEPTANCE_ALREADY_PASSED with acceptance_id message', () => {
  const axiosError = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as any,
    data: {
      code: 'ACCEPTANCE_ALREADY_PASSED',
      message: 'ACCEPTANCE_ALREADY_PASSED',
      errors: [{ message: '105' }],
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 409);
  assert.equal(parsed.code, 'ACCEPTANCE_ALREADY_PASSED');
  assert.match(parsed.message, /Đơn hàng đã có biên bản nghiệm thu đạt \(#BB-105\)/);
});

test('parseApiError: parses ACCEPTANCE_ALREADY_PASSED fallback message without errors array', () => {
  const axiosError = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as any,
    data: {
      code: 'ACCEPTANCE_ALREADY_PASSED',
      message: 'ACCEPTANCE_ALREADY_PASSED',
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 409);
  assert.equal(parsed.code, 'ACCEPTANCE_ALREADY_PASSED');
  assert.match(parsed.message, /Đơn hàng đã có biên bản nghiệm thu đạt/);
});

test('parseApiError: parses QUOTATION_DUPLICATE with quotation_code', () => {
  const axiosError = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as any,
    data: {
      code: 'QUOTATION_DUPLICATE',
      message: 'QUOTATION_DUPLICATE',
      errors: [{ message: 'BG-20261129-01' }],
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 409);
  assert.equal(parsed.code, 'QUOTATION_DUPLICATE');
  assert.match(parsed.message, /Báo giá này có nội dung trùng với báo giá đã được duyệt \(Mã: BG-20261129-01\)/);
});

test('parseApiError: parses QUOTATION_DUPLICATE fallback message', () => {
  const axiosError = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as any,
    data: {
      code: 'QUOTATION_DUPLICATE',
      message: 'QUOTATION_DUPLICATE',
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 409);
  assert.equal(parsed.code, 'QUOTATION_DUPLICATE');
  assert.match(parsed.message, /Báo giá này có nội dung trùng với báo giá đã được khách hàng phê duyệt/);
});

test('parseApiError: parses OUTSIDE_BOOKING_WINDOW with TOO_SOON', () => {
  const axiosError = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as any,
    data: {
      code: 'OUTSIDE_BOOKING_WINDOW',
      message: 'OUTSIDE_BOOKING_WINDOW',
      errors: [{ field: 'preferred_time', message: 'TOO_SOON' }],
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 400);
  assert.equal(parsed.code, 'OUTSIDE_BOOKING_WINDOW');
  assert.match(parsed.message, /sau ít nhất 45 phút/);
});

test('parseApiError: parses OUTSIDE_BOOKING_WINDOW with OUTSIDE_HOURS', () => {
  const axiosError = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as any,
    data: {
      code: 'OUTSIDE_BOOKING_WINDOW',
      message: 'OUTSIDE_BOOKING_WINDOW',
      errors: [{ field: 'scheduled_start', message: 'OUTSIDE_HOURS' }],
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 400);
  assert.equal(parsed.code, 'OUTSIDE_BOOKING_WINDOW');
  assert.match(parsed.message, /từ 08:00 đến 20:00/);
});

test('parseApiError: parses OUTSIDE_BOOKING_WINDOW with TOO_FAR', () => {
  const axiosError = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as any,
    data: {
      code: 'OUTSIDE_BOOKING_WINDOW',
      message: 'OUTSIDE_BOOKING_WINDOW',
      errors: [{ field: 'preferred_time', message: 'TOO_FAR' }],
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 400);
  assert.equal(parsed.code, 'OUTSIDE_BOOKING_WINDOW');
  assert.match(parsed.message, /trong vòng 7 ngày tới/);
});

test('parseApiError: parses OUTSIDE_BOOKING_WINDOW fallback message', () => {
  const axiosError = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as any,
    data: {
      code: 'OUTSIDE_BOOKING_WINDOW',
      message: 'OUTSIDE_BOOKING_WINDOW',
    },
  });

  const parsed = parseApiError(axiosError);
  assert.equal(parsed.status, 400);
  assert.equal(parsed.code, 'OUTSIDE_BOOKING_WINDOW');
  assert.match(parsed.message, /Giờ hẹn phải từ 08:00–20:00/);
});
