export type ExtensionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

export interface ExtensionItem {
  request_id: number;
  request_code: string;
  request_status: string;
  visit_id: number;
  visit_number: number;
  visit_status: string;
  scheduled_start: string;
  scheduled_end: string;
  technician: {
    technician_id: number;
    full_name: string;
    employee_code?: string;
  };
  extension: {
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reason: string;
    proposed_end?: string | null;
    requested_at: string;
    decided_at?: string | null;
    decision_notes?: string | null;
  };
}

export interface ExtensionListParams {
  status?: ExtensionStatus;
  page?: number;
  limit?: number;
}

export interface ExtensionListResponse {
  items: ExtensionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ExtensionDecisionPayload {
  decision: 'APPROVED' | 'REJECTED';
  scheduled_end?: string;
  note?: string;
}

export interface ExtensionDecisionResponse {
  request_id: number;
  visit_id: number;
  extension_status: 'APPROVED' | 'REJECTED';
  scheduled_end?: string;
}
