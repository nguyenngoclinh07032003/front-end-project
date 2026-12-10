export interface DashboardOperationsBlock {
  period?: string;
  today?: {
    date?: string;
    created?: number;
    completed?: number;
  };
  last_7_days?: {
    created?: number;
    by_type?: Record<string, number>;
    by_source?: Record<string, number>;
    completed?: number;
    cancelled?: number;
  };
  open_now?: {
    total?: number;
    by_group?: Record<string, number>;
  };
  revenue?: {
    today?: number;
    last_7_days?: number;
    orders_missing_amount?: number;
  } | null;
  daily?: Array<{
    date: string;
    created: number;
    completed: number;
    cancelled?: number;
  }>;
}

export interface DashboardTechniciansBlock {
  period?: string;
  total?: number;
  top_by_active_jobs?: Array<{
    technician_id?: number | string;
    user_id?: number | string;
    full_name?: string;
    technician_name?: string;
    active_jobs_count?: number;
    active_jobs?: number;
    phone?: string;
  }>;
}

export interface DashboardOverdueItem {
  request_id: number;
  request_code?: string;
  customer_name?: string;
  service_name?: string;
  overdue_minutes?: number;
  preferred_time?: string;
  status?: string;
}

export interface DashboardOverdueJobsBlock {
  total?: number;
  items?: DashboardOverdueItem[];
}

export interface DashboardOfficeQueueBlock {
  waiting_technician?: number;
  in_service?: number;
  awaiting_payment?: number;
  awaiting_acceptance?: number;
  warranty_review?: number;
  overdue?: number;
}

export interface DashboardAccountsBlock {
  total?: number;
  by_role?: Record<string, number>;
  by_status?: Record<string, number>;
}

export interface DashboardRecentActivityItem {
  at?: string;
  created_at?: string;
  type?: string;
  action?: string;
  entity?: string;
  level?: string;
  actor?: {
    user_id?: string | number;
    full_name?: string;
    role_code?: string;
  } | null;
  detail?: string;
  request_id?: string;
}

export interface DashboardBlocks {
  operations?: DashboardOperationsBlock;
  technicians?: DashboardTechniciansBlock;
  overdue_jobs?: DashboardOverdueJobsBlock;
  office_queue?: DashboardOfficeQueueBlock;
  accounts?: DashboardAccountsBlock;
  recent_activity?: DashboardRecentActivityItem[];
}

export interface DashboardData {
  generated_at: string;
  blocks: DashboardBlocks;
}
