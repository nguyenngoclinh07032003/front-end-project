export interface ReportsSummary {
  period: {
    from: string;
    to: string;
  };
  overview: {
    total_created: number;
    total_completed: number;
    total_cancelled: number;
    total_revenue?: number;
    completion_rate?: number;
  };
  by_type?: Record<string, number>;
  by_source?: Record<string, number>;
  daily: Array<{
    date: string;
    created: number;
    completed: number;
    cancelled?: number;
    revenue?: number;
  }>;
}

export interface TechnicianReportItem {
  technician_id: number | string;
  full_name: string;
  technician_code?: string;
  phone?: string;
  completed_jobs: number;
  active_jobs: number;
  avg_rating?: number;
  on_time_rate?: number;
}

export interface ReportJobItem {
  request_id: number;
  request_code: string;
  request_type: string;
  request_status: string;
  customer_name: string;
  customer_phone?: string;
  service_name?: string;
  technician_name?: string;
  preferred_time?: string;
  overdue_minutes?: number;
  created_at: string;
}

export interface ReportsJobsResponse {
  items: ReportJobItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}
