import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { collaboratorOrdersApi, collaboratorsApi } from './collaborator-orders.api';

/** Paginated collaborators table */
export function useCollaborators(
  params: object,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.collaborators.list(params),
    queryFn: ({ signal }) => collaboratorsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

/** Active collaborators dropdown — refreshed by collaborator mutations */
export function useActiveCollaboratorOptions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.collaborators.options(),
    queryFn: ({ signal }) => collaboratorsApi.list({ isActive: true }, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 10 * 60 * 1000,
    enabled: options.enabled ?? true,
  });
}

/** Paginated collaborator orders — NO POLLING */
export function useCollaboratorOrders(params: object) {
  return useQuery({
    queryKey: queryKeys.collaboratorOrders.list(params),
    queryFn: ({ signal }) => collaboratorOrdersApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
