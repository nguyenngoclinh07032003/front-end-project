import type { RequestProcedure } from '@/schemas/request.schemas';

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
export type PaymentChannel = 'PAYOS' | 'CASH' | 'BANK_MANUAL' | 'MIXED';
export type CashHandoverStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'CONFIRMED' | 'REJECTED';

export interface PaymentSummary {
  channel: PaymentChannel | null; // null = chưa có khoản nào được xác nhận
  amount_due?: number | null; // tổng hóa đơn hiện tại
  paid_amount: number; // đã nhận (đã xác nhận)
  remaining_amount: number; // còn phải thu
  paid_in_full: boolean; // phải trả > 0 và đã đủ
  cash_handover_status: CashHandoverStatus | null; // null = không có tiền mặt do THỢ thu
  cash_held_by_technician: number; // tiền mặt thợ thu mà phiếu nộp CHƯA được duyệt (VND)
  handover_ids: number[]; // các phiếu nộp tiền chứa tiền của đơn này
  auto_accepted: boolean; // đơn đã được hệ thống tự nghiệm thu qua payOS
}

export interface CheckPayosResult {
  checked_links: number; // số link payOS đã hỏi (0 = đơn chưa tạo mã QR payOS nào)
  credited_transactions: number; // số giao dịch MỚI được ghi tiền lần này
  links: Array<{
    payment_id: number;
    link_status: string | null;
    results: string[];
    error?: string;
  }>;
  bill: OfficeBillDetailResponse;
}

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

export interface RequestTechnicianSummary {
  technician_id: number;
  full_name: string;
  employee_code?: string;
  assignment_status?: string;
}

export type MaterialWarrantyStatus =
  | 'PENDING'
  | 'VALID'
  | 'EXPIRING_SOON'
  | 'OUT_OF_WARRANTY'
  | 'REPLACED'
  | 'VOID';

export interface MaterialWarrantyItem {
  warranty_id: number;
  request_id?: number;
  quotation_item_id?: number;
  material_name?: string;
  serial_number?: string | null;
  warranty_code?: string | null;
  external_warranty_code?: string | null;
  warranty_status?: MaterialWarrantyStatus;
  status?: MaterialWarrantyStatus;
  warranty_months?: number;
  warranty_days?: number;
  remaining_days?: number;
  starts_at?: string | null;
  expires_at?: string | null;
  supplier_name?: string | null;
  notes?: string | null;
  void_reason?: string | null;
  replacement_notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SupportTechnicianItem {
  id?: number;
  support_id?: number;
  request_id?: number;
  technician_id: number;
  full_name?: string;
  technician_name?: string;
  employee_code?: string;
  technician_code?: string;
  phone?: string;
  category_ids?: number[];
  category_names?: string[];
  covered_categories?: Array<{ category_id: number; category_name: string }>;
  assigned_at?: string;
}

export interface QuotationItemSummary {
  quotation_item_id: number;
  item_type: 'SERVICE' | 'MATERIAL' | 'LABOR' | 'OTHER';
  description_snapshot: string;
  quantity: number;
  unit_price: string | number;
  is_external_purchase: boolean;
  receipt_attachment_id: number | null;
  warranties?: MaterialWarrantyItem[];
  material_warranty?: MaterialWarrantyItem | null;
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

export interface OfficeBillPaymentItem {
  payment_id: number;
  amount: number;
  method: 'CASH' | 'BANK_TRANSFER' | string;
  channel?: 'ONLINE' | 'COUNTER' | string;
  status: 'CONFIRMED' | 'PENDING' | 'REJECTED' | string;
  paid_at: string;
  created_at?: string;
  transaction_reference?: string | null;
  notes?: string | null;
  recorded_by?: number | null;
  received_by?: number | null;
}

export interface OfficeBillDetailResponse {
  request_id: number;
  request_code: string;
  request_status: RequestStatus | string;
  payment_method?: PaymentMethod | string;
  bill?: BillSummary & Record<string, unknown>;
  paid_amount: number;
  remaining_amount: number;
  payment_status: PaymentStatus;
  cash_claim_pending?: boolean;
  overpaid_amount?: number;
  payments: OfficeBillPaymentItem[];
  payment_summary?: PaymentSummary | null;
}

// --- Acceptance Records (SUC-089 -> 091) ---
export interface AcceptanceRecordItem {
  acceptance_id: number;
  request_id: number;
  acceptance_outcome: 'PASSED' | 'FAILED';
  customer_confirmation_method: 'APP_SIGNATURE' | 'OTP' | 'PAPER' | 'PAYOS_AUTO';
  acceptance_date?: string;
  notes?: string | null;
  recorded_by?: number | null;
  created_at: string;
  updated_at?: string;
}

export interface CreateAcceptanceRecordPayload {
  acceptance_outcome: 'PASSED' | 'FAILED';
  customer_confirmation_method: 'APP_SIGNATURE' | 'OTP' | 'PAPER';
  acceptance_date?: string;
  notes?: string;
}

export interface UpdateAcceptanceRecordPayload {
  acceptance_outcome?: 'PASSED' | 'FAILED';
  customer_confirmation_method?: 'APP_SIGNATURE' | 'OTP' | 'PAPER';
  acceptance_date?: string;
  notes?: string | null;
}

// --- Invoices (SUC-092 -> 093) ---
export interface InvoiceRecordItem {
  invoice_id: number;
  request_id: number;
  invoice_reference: string;
  issued_date: string;
  invoice_amount: number;
  invoice_status: 'ISSUED' | 'PAID' | 'CANCELLED';
  notes?: string | null;
  recorded_by?: number | null;
  created_at: string;
  updated_at?: string;
}

export interface CreateInvoicePayload {
  invoice_reference: string;
  invoice_amount: number | string;
  issued_date?: string;
  notes?: string;
}

export interface UpdateInvoicePayload {
  invoice_reference?: string;
  invoice_amount?: number | string;
  issued_date?: string;
  invoice_status?: 'ISSUED' | 'PAID' | 'CANCELLED';
  notes?: string | null;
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
  visit_number?: number;
  visit_status?: string;
  scheduled_start?: string;
  scheduled_end?: string | null;
  work_performed?: string | null;
  customer_signature?: string | null;
  follow_up_reason?: string | null;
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
  customer?: CustomerSummary | null;
  contact_name?: string;
  contact_phone?: string;
  address_text?: string;
  customer_tier_code?: string | null;
  customer_tier_name?: string | null;
  preferred_time: string;
  preferred_time_end?: string | null;
  problem_description?: string;
  assigned_technician?: AssignedTechnicianSummary | null;
  technician?: RequestTechnicianSummary | null;
  bill?: BillSummary;
  payment_summary?: PaymentSummary | null;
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
  amount_due?: number | null;
  estimated_total?: number;
  visits?: VisitSummary[];
  procedure?: RequestProcedure | Array<{ step: number; name: string; status: string }> | null;
  review?: {
    rating?: number;
    comment?: string;
    created_at?: string;
  } | null;
  warranty?: EWarrantyInfo | null;
  original_warranty?: EWarrantyInfo | null;
  warranty_start_date?: string | null;
  warranty_end_date?: string | null;
  support_technicians?: SupportTechnicianItem[];
  material_warranties?: MaterialWarrantyItem[];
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

export type RequestSortField = 'created_at' | 'updated_at' | 'preferred_time' | 'request_code';
export type SortOrder = 'asc' | 'desc';

export interface OfficeListFilterParams {
  status?: StatusGroup | string;
  source?: RequestSource;
  request_type?: RequestType;
  search?: string;
  customer_id?: number | string;
  customer_user_id?: number | string;
  page?: number;
  limit?: number;
  sort?: RequestSortField;
  order?: SortOrder;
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
  allow_non_working_day?: boolean;
  allow_outside_booking_window?: boolean;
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
  allow_non_working_day?: boolean;
  allow_outside_booking_window?: boolean;
}

// Payload for POST /office/requests/:id/warranty-decision
export type WarrantyStatus = 'NO_WARRANTY' | 'NONE' | 'VALID' | 'EXPIRING_SOON' | 'OUT_OF_WARRANTY';

export interface WarrantyPhaseItem {
  title?: string;
  warranty_days?: number;
  support_days?: number;
  starts_at?: string;
  expires_at?: string;
  remaining_days?: number;
  is_active?: boolean;
  tier_code?: string;
  tier_name?: string;
  part_discount_percent?: number;
  benefits?: string[];
}

export interface EWarrantyInfo {
  warranty_code: string | null;
  warranty_days: number | null;
  starts_at: string | null;
  expires_at: string | null;
  remaining_days: number | null;
  status: WarrantyStatus;
  terms: string | null;
  current_phase?: 'FREE_WARRANTY' | 'MEMBERSHIP_SUPPORT' | 'EXPIRED' | string;
  phase_1?: WarrantyPhaseItem | null;
  phase_2?: WarrantyPhaseItem | null;
  allowed_action?: string | null;
}

export interface WarrantyDecisionPayload {
  decision: 'APPROVED' | 'REJECTED';
  note?: string; // required min 5 chars when REJECTED
}

export interface WarrantyDecisionResponse {
  request_status: string;
  warning?: 'APPROVED_OUT_OF_WARRANTY' | string;
}

// Lịch sử phân công thợ (chỉ văn phòng): GET /office/requests/:id/assignments, cũ → mới
export interface RequestAssignmentItem {
  assignment_id: number;
  visit_id: number;
  visit_number?: number | null;
  technician_id: number;
  technician_name: string;
  employee_code: string;
  assignment_role: 'LEAD' | 'SUPPORT';
  assignment_status: 'ACTIVE' | 'ENDED' | 'CANCELLED' | (string & {});
  /** MANAGER | SELF_ACCEPT | SYSTEM */
  assignment_source: string;
  assigned_by_id: number | null;
  assigned_by_name: string | null;
  assigned_at: string;
  ended_at: string | null;
  end_reason: string | null;
  /** Lý do văn phòng nhập khi gán / đổi thợ */
  office_note: string | null;
}

export interface RequestAssignmentListResponse {
  items: RequestAssignmentItem[];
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
  team_eligible?: boolean;
  covered_category_ids?: number[];
}

export interface ReplaceMaterialWarrantyPayload {
  new_serial_number?: string;
  reason: string;
  notes?: string;
}

export interface UpdateMaterialWarrantyPayload {
  serial_number?: string;
  warranty_months?: number;
  warranty_days?: number;
  notes?: string;
}

export interface VoidMaterialWarrantyPayload {
  reason: string;
}

export interface AssignTeamSupportItem {
  technician_id: number;
  category_ids?: number[];
  assignment_id?: number;
}

export interface AssignTeamPayload {
  lead_technician_id: number;
  supports?: AssignTeamSupportItem[];
  note?: string;
}

export interface AssignTeamResponse {
  request_id: number;
  request_status: string;
  assignment_id: number;
  technician_id: number;
  assignment_source: string;
  supports?: AssignTeamSupportItem[];
  missing_category_ids?: number[];
}

// Follow-up visit payloads (SUC-076 -> 078)
export interface ScheduleFollowUpPayload {
  scheduled_start: string; // ISO 8601
  scheduled_end: string; // ISO 8601
  technician_id?: number;
  note?: string;
  allow_non_working_day?: boolean;
  allow_outside_booking_window?: boolean;
}

export interface RescheduleFollowUpPayload {
  scheduled_start?: string;
  scheduled_end?: string;
  technician_id?: number;
  reason: string; // required min 5 chars
  allow_non_working_day?: boolean;
  allow_outside_booking_window?: boolean;
}

export interface FollowUpVisitResponse {
  request_id: number;
  request_status: string;
  previous_visit_id?: number;
  visit: {
    visit_id: number;
    visit_number: number;
    visit_status: string;
    scheduled_start: string;
    scheduled_end: string;
  };
  assignment_id: number;
  technician_id: number;
  time_changed?: boolean;
  technician_changed?: boolean;
}

