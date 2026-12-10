export interface ReportsRevenueSummary {
  total: number;
  orders_counted: number;
  orders_missing_amount: number;
  daily: Array<{
    date: string;
    amount: number;
  }>;
}

export interface ReportsSummary {
  period: {
    from: string;
    to: string;
    days?: number;
  };
  requests: {
    created: number;
    completed: number;
    cancelled: number;
    by_type?: Record<string, number>;
    by_source?: Record<string, number>;
  };
  revenue?: ReportsRevenueSummary | null;
  status_breakdown?: Array<{
    status: string;
    count: number;
  }>;
  open_now?: Record<string, number | string>;
  daily: Array<{
    date: string;
    created: number;
    completed: number;
    cancelled?: number;
  }>;
}

export interface TechnicianReportItem {
  technician_id: number | string;
  full_name: string;
  employee_code?: string;
  is_accepting_jobs?: boolean;
  active_jobs: number;
  assigned?: number;
  completed: number;
  ended_early?: number;
  late_arrivals?: number;
  rating_average: number | null;
  review_count?: number;
}

export interface ReportsTechniciansResponse {
  period?: {
    from: string;
    to: string;
    days?: number;
  };
  items: TechnicianReportItem[];
}

export interface ReportJobItem {
  request_id: number;
  request_code: string;
  request_status: string;
  request_type: string;
  request_source: string;
  contact_name: string;
  address_text?: string;
  preferred_time?: string;
  preferred_time_end?: string;
  appointment_start?: string;
  overdue_minutes: number | null;
  late_tier?: string | null;
  visit_status?: string | null;
  follow_up_reason?: string | null;
  remaining_work?: string | null;
  technician: {
    technician_id: number;
    full_name: string;
    employee_code?: string;
  } | null;
  travel_started_at?: string | null;
  arrived_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ReportsJobsResponse {
  view: string;
  items: ReportJobItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
