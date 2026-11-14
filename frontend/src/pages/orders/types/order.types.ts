export type RequestStatus =
  | 'RECEIVED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'DIAGNOSED_PENDING_QUOTATION'
  | 'READY_FOR_REPAIR'
  | 'PENDING_PAYMENT'
  | 'PARTIALLY_PAID_RECEIVABLE'
  | 'READY_FOR_ACCEPTANCE'
  | 'PENDING_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED_BY_CUSTOMER'
  | 'CANCELLED_BY_STAFF'
  | 'WARRANTY_PENDING'
  | 'OUT_OF_WARRANTY';

export type StatusGroup =
  | 'ALL'
  | 'WAITING_TECHNICIAN'
  | 'IN_SERVICE'
  | 'AWAITING_PAYMENT'
  | 'AWAITING_ACCEPTANCE'
  | 'WARRANTY_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED';

export type RequestSource = 'APP' | 'HOTLINE' | 'REWORK';
export type RequestType = 'STANDARD' | 'WARRANTY';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER';
export type PaymentStatus =
  | 'UNPAID'
  | 'PENDING'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'NOTHING_TO_PAY';

export interface CustomerSummary {
  customer_id: number;
  customer_name: string;
  has_account: boolean;
}

export interface AssignedTechnicianSummary {
  technician_id: number;
  technician_name: string;
  technician_code: string;
  phone: string;
}

export interface QuotationItemSummary {
  quotation_item_id: number;
  item_type: 'SERVICE' | 'MATERIAL' | 'LABOR' | 'OTHER';
  description_snapshot: string;
  quantity: number;
  unit_price: string | number;
  is_external_purchase: boolean;
  receipt_attachment_id: number | null;
}

export interface QuotationSummary {
  quotation_id: number;
  type: 'INITIAL' | 'SUPPLEMENTAL' | string;
  status:
    | 'PENDING'
    | 'APPROVED'
    | 'REJECTED'
    | 'REVISED'
    | 'REVISION_REQUESTED'
    | string;
  quotation_total?: number;
  items: QuotationItemSummary[];
}

export interface BillSummary {
  booked_amount: number;
  quotation_total: number;
  supplemental_total: number;
  external_purchase_total: number;
  voucher_discount_amount: number;
  amount_due: number;
  paid_amount: number;
  remaining_amount: number;
  payment_status: PaymentStatus;
}

export interface TimelineEntry {
  previous_status?: RequestStatus | string | null;
  new_status?: RequestStatus | string;
  status?: RequestStatus;
  status_label?: string;
  reason?: string | null;
  changed_at?: string;
  time?: string;
  changed_by?: string | null;
}

export interface VisitSummary {
  visit_id?: number;
  visit_status?: string;
  scheduled_start?: string;
  scheduled_end?: string;
  work_performed?: string | null;
}

export interface ServiceItemSummary {
  service_id: number;
  service_name?: string;
  price?: number;
  qty: number;
}

export interface OfficeRequestItem {
  request_id: number;
  request_code: string;
  request_type: RequestType;
  request_source: RequestSource;
  request_status: RequestStatus;
  status_label: string;
  original_request_id?: number | null;
  customer: CustomerSummary | null;
  contact_name: string;
  contact_phone: string;
  address_text: string;
  preferred_time: string;
  preferred_time_end?: string | null;
  problem_description?: string;
  assigned_technician?: AssignedTechnicianSummary | null;
  bill?: BillSummary;
  quotations?: QuotationSummary[];
  timeline?: TimelineEntry[];
  address?: {
    address_text: string;
    contact_name: string;
    contact_phone: string;
  };
  items?: ServiceItemSummary[];
  services_summary?: string[];
  item_count?: number;
  goods_amount?: number;
  product_discount_amount?: number;
  combo_discount_amount?: number;
  voucher_code?: string | null;
  voucher_discount_amount?: number;
  estimated_total?: number;
  visits?: VisitSummary[];
  procedure?: Array<{ step: number; name: string; status: string }> | null;
  review?: {
    rating?: number;
    comment?: string;
    created_at?: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface OfficeRequestListResponse {
  items: OfficeRequestItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface OfficeListFilterParams {
  status?: StatusGroup | string;
  source?: RequestSource;
  request_type?: RequestType;
  search?: string;
  page?: number;
  limit?: number;
}

// Payload for POST /office/requests (Hotline Booking)
export interface CreateHotlineRequestPayload {
  customer_id?: number;
  customer?: {
    name: string;
    phone: string;
    email?: string;
  };
  new_address: {
    address_text: string;
    ward_code?: number;
    contact_name: string;
    contact_phone: string;
  };
  preferred_time: string;
  preferred_time_end?: string | null;
  items: Array<{
    service_id: number;
    qty: number;
  }>;
  problem_description?: string;
  preferred_payment_method?: PaymentMethod;
  voucher_code?: string;
}

// Payload for POST /office/requests/:id/cancel
export interface CancelRequestPayload {
  reason: string; // 5 - 500 characters
}

// Payload for POST /office/requests/:id/payments/confirm
export interface ConfirmPaymentPayload {
  method: PaymentMethod;
  note?: string;
}

// Payload for POST /office/requests/:id/acceptance
export interface AcceptancePayload {
  decision: 'APPROVED';
  note?: string;
}

// Payload for POST /office/requests/:id/rework
export interface ReworkPayload {
  preferred_time: string;
  preferred_time_end?: string | null;
  note?: string;
}

// Payload for POST /office/requests/:id/warranty-decision
export interface WarrantyDecisionPayload {
  decision: 'APPROVED' | 'REJECTED';
  note?: string; // required min 5 chars when REJECTED
}

// Candidate for assignment
export interface TechnicianCandidate {
  technician_id: number;
  technician_name: string;
  technician_code: string;
  phone: string;
  eligible: boolean;
  reasons: string[];
  score: number;
  distance_m?: number;
  rating_average?: number;
}

