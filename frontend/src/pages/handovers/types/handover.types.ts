export type HandoverStatus = 'SUBMITTED' | 'CONFIRMED' | 'REJECTED';

export interface HandoverItemPayment {
  payment_id: number;
  request_id: number;
  request_code: string;
  amount: number;
  paid_at: string;
  service_name?: string | null;
  services_summary?: string[] | null;
  problem_description?: string | null;
  services?: Array<{
    service_id?: number;
    service_name?: string;
    quantity?: number;
    qty?: number;
    price?: number;
    selected_price?: string | number;
  }>;
  items?: Array<{
    service_id?: number;
    service_name?: string;
    quantity?: number;
    qty?: number;
    price?: number;
    selected_price?: string | number;
  }>;
}

export interface HandoverTechnician {
  user_id: number;
  full_name: string;
  technician_code?: string;
  phone?: string;
}

export interface HandoverItem {
  handover_id: number;
  handover_status: HandoverStatus;
  technician: HandoverTechnician;
  submitted_at: string;
  confirmed_at?: string | null;
  confirmed_by?: number | null;
  notes?: string | null;
  total_amount: number;
  items: HandoverItemPayment[];
}

export interface HandoversResponse {
  items: HandoverItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
    total_pages?: number;
  };
}

export interface HandoversFilterParams {
  status?: string;
  technician_id?: string | number;
  page?: number;
  limit?: number;
}
