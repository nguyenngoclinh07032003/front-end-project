export type ReceivableStatus =
  | 'PENDING_PAYMENT'
  | 'PARTIALLY_PAID_RECEIVABLE'
  | 'PENDING_REVIEW';

export interface FollowUpSummary {
  follow_up_at: string;
  collection_outcome: string;
  promised_payment_date?: string | null;
}

export interface ReceivableItem {
  request_id: number;
  request_code: string;
  request_type: string;
  request_status: ReceivableStatus | string;
  customer_id: number;
  customer_user_id?: number | null;
  customer_name: string;
  contact_phone: string;
  amount_due: number;
  paid_amount: number;
  remaining_amount: number;
  payment_due_date: string | null;
  is_overdue: boolean;
  overdue_days: number;
  last_follow_up: FollowUpSummary | null;
  updated_at: string;
}

export interface ReceivableListResponse {
  items: ReceivableItem[];
  summary: {
    overdue_count: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface FollowUpDetailItem {
  follow_up_id: number;
  follow_up_at: string;
  recorded_by?: number | null;
  recorded_by_name?: string | null;
  collection_outcome: string;
  payment_commitment?: string | null;
  promised_payment_date?: string | null;
  notes?: string | null;
}

export interface ReceivableDetailResponse extends Omit<ReceivableItem, 'last_follow_up'> {
  follow_ups: FollowUpDetailItem[];
}

export interface RecordFollowUpPayload {
  collection_outcome: string; // 1 - 500 characters
  payment_commitment?: string; // <= 1000 characters
  promised_payment_date?: string; // YYYY-MM-DD
  notes?: string; // <= 1000 characters
  payment_due_date?: string; // YYYY-MM-DD
}

export interface RecordFollowUpResponse {
  follow_up_id: number;
  request_id: number;
  payment_due_date: string | null;
  is_overdue: boolean;
  overdue_days: number;
}

export interface ReceivableFilterParams {
  search?: string;
  status?: ReceivableStatus;
  overdue?: 'true' | 'false';
  page?: number;
  limit?: number;
}
