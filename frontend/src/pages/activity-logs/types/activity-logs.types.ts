export interface ActivityLogActor {
  user_id?: string | number;
  full_name?: string;
  role_code?: string;
}

export interface ActivityLogItem {
  at: string;
  type: 'OPERATION' | 'AUTH' | string;
  action: string;
  entity: string;
  level: 'INFO' | 'WARN' | 'ERROR' | string;
  actor: ActivityLogActor | null;
  subject?: unknown;
  detail: string;
  meta?: Record<string, unknown> | null;
  request_id?: string;
}

export interface ActivityLogsResponse {
  items: ActivityLogItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
  retention?: {
    max_entries: number;
  };
}

export interface ActivityLogsFilterParams {
  type?: string;
  action?: string;
  entity?: string;
  actor_id?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}
