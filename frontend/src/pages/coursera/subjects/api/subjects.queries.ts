import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import type { SubjectItem } from '../types';
import { subjectsApi } from './subjects.api';

/** Paginated subjects table */
export function useSubjects(params: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.subjects.list(params),
    queryFn: ({ signal }) => subjectsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/**
 * Shared course dropdown (customer orders, collaborator orders…).
 * Lives under `subjects.*` so subject mutations refresh every dropdown.
 */
export function useSubjectOptions(options: { enabled?: boolean } = {}) {
  const query = useQuery({
    queryKey: queryKeys.subjects.options(),
    queryFn: ({ signal }) => subjectsApi.list({ limit: 100 }, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 10 * 60 * 1000,
    enabled: options.enabled ?? true,
  });

  const subjects = useMemo<SubjectItem[]>(() => {
    const data: unknown = query.data;
    if (Array.isArray(data)) return data as SubjectItem[];
    return (data as { items?: SubjectItem[] } | undefined)?.items ?? [];
  }, [query.data]);

  return { ...query, subjects };
}
