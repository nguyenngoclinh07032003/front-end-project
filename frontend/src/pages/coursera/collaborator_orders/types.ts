export type CredentialStatus = 'unverified' | 'ok' | 'invalid';

export interface CollaboratorBrief {
  id: number;
  fullName: string;
  isActive: boolean;
  phone?: string | null;
}

export interface CourseraAccount {
  id: number;
  customerName: string;
  courseraAccount: string;
  hasPassword: boolean;
  password?: string | null; // Chỉ có khi có quyền customer_orders:view_credential
  passwordError?: boolean; // True nếu giải mã phía server thất bại
  credentialStatus: CredentialStatus;
  credentialCheckedAt?: string | null;
  credentialCheckedByName?: string | null;
  orderCount?: number;
  note?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CollaboratorOrderItem {
  id: number;
  collaboratorId?: number;
  collaborator: CollaboratorBrief;
  accountId?: number;
  account: CourseraAccount;
  courseId: number;
  courseCode: string;
  price: string; // Database NUMERIC(12,2) chuỗi (ví dụ "1500000.00")
  assignedUserId: number | null;
  assignedUserName: string | null;
  isCompleted: boolean;
  hasCertificate: boolean;
  isPaid: boolean;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CollaboratorOrderListPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CollaboratorOrderListResponse {
  items: CollaboratorOrderItem[];
  pagination: CollaboratorOrderListPagination;
}

export interface CreateOrderAccountPayload {
  customerName: string; // max 150
  courseraAccount: string; // max 255
  password?: string;
}

export interface CreateCollaboratorOrderBaseDto {
  collaboratorId: number; // BẮT BUỘC
  courseId: number;
  price?: number; // max 2 decimals, >= 0
  assignedUserId?: number | null;
  isCompleted?: boolean;
  hasCertificate?: boolean;
  isPaid?: boolean;
  note?: string | null;
}

export type CreateCollaboratorOrderDto =
  | (CreateCollaboratorOrderBaseDto & { accountId: number })
  | (CreateCollaboratorOrderBaseDto & { account: CreateOrderAccountPayload });

export interface UpdateCollaboratorOrderDto {
  collaboratorId?: number; // Cho phép sửa CTV
  accountId?: number; // Cho phép chuyển đơn sang tài khoản khác
  courseId?: number;
  price?: number;
  assignedUserId?: number | null; // null bỏ phân công
  isCompleted?: boolean;
  hasCertificate?: boolean;
  isPaid?: boolean;
  note?: string | null;
}

export interface AccountPasswordMismatchDetails {
  accountId: number;
  orderCount: number;
}

export interface AccountPasswordMismatchError {
  code: 'ACCOUNT_PASSWORD_MISMATCH';
  message: string;
  details: AccountPasswordMismatchDetails;
}

export interface CollaboratorInactiveError {
  code: 'COLLABORATOR_INACTIVE';
  message: string;
  details?: { collaboratorId: number };
}

export type CollaboratorOrderSortBy = 'price' | 'created_at' | 'updated_at';

export interface SubjectOption {
  id: number;
  code: string;
}

export interface AssigneeOption {
  id: number;
  username: string;
  fullName?: string | null;
}

export interface CollaboratorOption {
  id: number;
  fullName: string;
  isActive: boolean;
  phone?: string | null;
}

export interface CustomerAccountOption {
  id: number;
  customerName: string;
  courseraAccount: string;
}

export type AccountActionType = 'create' | 'reuse' | 'fill-password';

export interface CollaboratorOrderImportPreviewItem {
  rowNumber: number;
  collaboratorName: string;
  collaboratorId?: number;
  customerName: string;
  courseCode: string;
  courseraAccount: string;
  hasPassword: boolean;
  price?: string;
  assignee?: string;
  accountAction?: AccountActionType;
  status: 'ready' | 'duplicate' | 'invalid';
  warnings?: string[];
  errors?: string[];
}

export interface CollaboratorOrderImportSummary {
  totalRows: number;
  ready: number;
  duplicate: number;
  invalid: number;
  newAccounts?: number;
  collaborators: number; // số CTV khác nhau trong ready rows sẽ ghi
}

export interface CollaboratorOrderImportPreviewResponse {
  importId: string;
  expiresInSeconds: number;
  summary: CollaboratorOrderImportSummary;
  items: CollaboratorOrderImportPreviewItem[];
}

export interface CollaboratorOrderImportConfirmResultItem {
  rowNumber: number;
  collaboratorName?: string;
  customerName: string;
  status: 'created' | 'failed';
  id?: number;
  error?: string;
}

export interface CollaboratorOrderImportConfirmResponse {
  created: number;
  failed: number;
  accountsCreated?: number;
  items: CollaboratorOrderImportConfirmResultItem[];
}

/**
 * Format raw currency string from database into standard Vietnamese Dong string.
 * Keeps exact string precision without floating point conversion.
 * e.g. "1500000.00" -> "1.500.000 ₫"
 */
export function formatCurrencyVND(rawPrice?: string | null): string {
  if (!rawPrice) return '0 ₫';
  try {
    const parts = String(rawPrice).split('.');
    const integerPart = parts[0] || '0';
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${formattedInteger} ₫`;
  } catch {
    return `${rawPrice} ₫`;
  }
}

// -------------------------------------------------------------
// Collaborator Management Types
// -------------------------------------------------------------

export interface CollaboratorItem {
  id: number;
  fullName: string;
  phone: string | null;
  note: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CollaboratorPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface CollaboratorListResponse {
  items: CollaboratorItem[];
  meta: CollaboratorPaginationMeta;
}

export interface CreateCollaboratorDto {
  fullName: string;
  phone?: string | null;
  note?: string | null;
  isActive?: boolean;
}

export interface UpdateCollaboratorDto {
  fullName?: string;
  phone?: string | null;
  note?: string | null;
  isActive?: boolean;
}

export type CollaboratorSortBy = 'full_name' | 'created_at' | 'updated_at';

export interface CollaboratorFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  sortBy?: CollaboratorSortBy;
  order?: 'asc' | 'desc';
}

