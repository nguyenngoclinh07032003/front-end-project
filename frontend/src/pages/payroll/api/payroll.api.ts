import { api } from '@/lib/axios.config';
import type {
  PayrollClosedRow,
  PayrollCloseRequest,
  PayrollCloseResponse,
  PayrollPreviewResponse,
  PayrollUnlockResponse,
} from '../types';

export interface PayrollPeriodParams {
  payMonth: number;
  payYear: number;
}

/** Pure HTTP layer for payroll. */
export const payrollApi = {
  /** Closed payroll rows. Strict query params: ONLY payMonth, payYear, userId */
  closed: (params: PayrollPeriodParams & { userId?: number }, signal?: AbortSignal) =>
    api.get<PayrollClosedRow[]>('/payroll', { params, signal }),

  /** POST but returns 200, creates NO database records. */
  preview: (dto: PayrollPeriodParams) =>
    api.post<PayrollPreviewResponse>('/payroll/preview', dto),

  /** Persists payroll rows and locks the attendance days of the period. 409 when fully closed. */
  close: (dto: PayrollCloseRequest) => api.post<PayrollCloseResponse>('/payroll/close', dto),

  /** Deletes closed rows and unlocks attendance days. */
  unlock: (dto: PayrollPeriodParams & { reason: string }) =>
    api.post<PayrollUnlockResponse>('/payroll/unlock', dto),
};
