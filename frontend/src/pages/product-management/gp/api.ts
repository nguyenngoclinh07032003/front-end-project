import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '@/lib/axios.config';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  BulkGptSlotDto,
  CreateGptAccountDto,
  CreateGptSlotDto,
  CreateGptTypeDto,
  GptAccount,
  GptAccountListParams,
  GptAccountListResponse,
  GptType,
  UpdateGptAccountDto,
  UpdateGptSlotDto,
  UpdateGptTypeDto,
} from './types';

// ── HTTP ────────────────────────────────────────────────────────────────

export const gptTypesApi = {
  /** ⚠ Bare array, NOT paginated — it feeds dropdowns. */
  list: (params: { activeOnly?: boolean } = {}, signal?: AbortSignal) =>
    api.get<GptType[]>('/inventory/gpt-types', { params, signal }),
  create: (dto: CreateGptTypeDto) =>
    api.post<GptType>('/inventory/gpt-types', dto),
  update: (id: number, dto: UpdateGptTypeDto) =>
    api.patch<GptType>(`/inventory/gpt-types/${id}`, dto),
  /** 422 GPT_TYPE_IN_USE */
  remove: (id: number) => api.delete<void>(`/inventory/gpt-types/${id}`),
};

export const gptAccountsApi = {
  list: (params: GptAccountListParams, signal?: AbortSignal) =>
    api.get<GptAccountListResponse>('/inventory/gpt-plus', { params, signal }),
  detail: (id: number, signal?: AbortSignal) =>
    api.get<GptAccount>(`/inventory/gpt-plus/${id}`, { signal }),
  create: (dto: CreateGptAccountDto) =>
    api.post<GptAccount>('/inventory/gpt-plus', dto),
  update: (id: number, dto: UpdateGptAccountDto) =>
    api.patch<GptAccount>(`/inventory/gpt-plus/${id}`, dto),
  /** Deletes every slot of the account too. */
  remove: (id: number) => api.delete<void>(`/inventory/gpt-plus/${id}`),

  // Slots — ALL return the whole account (freeSlots changes).
  addSlot: (id: number, dto: CreateGptSlotDto) =>
    api.post<GptAccount>(`/inventory/gpt-plus/${id}/slots`, dto),
  bulkSlots: (id: number, dto: BulkGptSlotDto) =>
    api.post<GptAccount>(`/inventory/gpt-plus/${id}/slots/bulk`, dto),
  updateSlot: (id: number, slotId: number, dto: UpdateGptSlotDto) =>
    api.patch<GptAccount>(`/inventory/gpt-plus/${id}/slots/${slotId}`, dto),
  removeSlot: (id: number, slotId: number) =>
    api.delete<GptAccount>(`/inventory/gpt-plus/${id}/slots/${slotId}`),
};

// ── Queries ─────────────────────────────────────────────────────────────

export function useGptTypes(
  options: { activeOnly?: boolean; enabled?: boolean } = {},
) {
  const activeOnly = options.activeOnly ?? false;
  return useQuery({
    queryKey: queryKeys.gptTypes.list({ activeOnly }),
    queryFn: ({ signal }) =>
      gptTypesApi.list(activeOnly ? { activeOnly: true } : {}, signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: options.enabled ?? true,
  });
}

export function useGptAccounts(
  params: GptAccountListParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.gptAccounts.list(params),
    queryFn: ({ signal }) => gptAccountsApi.list(params, signal),
    ...DEFAULT_QUERY_OPTIONS,
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled: options.enabled ?? true,
  });
}

export function useGptAccount(id: number | null) {
  return useQuery({
    queryKey: queryKeys.gptAccounts.detail(id ?? 0),
    queryFn: ({ signal }) => gptAccountsApi.detail(id as number, signal),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 0,
    enabled: id !== null && id > 0,
  });
}

// ── Mutations ───────────────────────────────────────────────────────────
//
// Dependency map:
// - gpt types   → type list (accountCount) + accounts embed type name/maxSlots
// - accounts    → account list + types.accountCount + items (an item now has an account)
// - slots       → this account (overwritten from response) + account list
//                 + shop customers (slotCount)

export function useCreateGptType() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateGptTypeDto) => gptTypesApi.create(dto),
    onSuccess: () => invalidate(queryKeys.gptTypes.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateGptType() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateGptTypeDto }) =>
      gptTypesApi.update(id, dto),
    onSuccess: () =>
      invalidate(queryKeys.gptTypes.all, queryKeys.gptAccounts.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteGptType() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => gptTypesApi.remove(id),
    onSuccess: () => invalidate(queryKeys.gptTypes.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useCreateGptAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CreateGptAccountDto) => gptAccountsApi.create(dto),
    onSuccess: () =>
      invalidate(queryKeys.gptAccounts.all, queryKeys.gptTypes.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateGptAccount() {
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateGptAccountDto }) =>
      gptAccountsApi.update(id, dto),
    onSuccess: (account) => {
      qc.setQueryData(queryKeys.gptAccounts.detail(account.id), account);
      return invalidate(queryKeys.gptAccounts.lists(), queryKeys.gptTypes.all);
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteGptAccount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: number) => gptAccountsApi.remove(id),
    onSuccess: () =>
      invalidate(
        queryKeys.gptAccounts.all,
        queryKeys.gptTypes.all,
        queryKeys.shopCustomers.all,
      ),
    meta: LOCAL_ERROR_META,
  });
}

/**
 * Every slot endpoint returns the WHOLE account. We write it straight into
 * the detail cache — never patch `slots`/`freeSlots` by hand.
 */
function useSlotMutation<V>(
  fn: (vars: V) => Promise<GptAccount>,
) {
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: fn,
    onSuccess: (account) => {
      qc.setQueryData(queryKeys.gptAccounts.detail(account.id), account);
      return invalidate(
        queryKeys.gptAccounts.lists(),
        queryKeys.shopCustomers.all,
      );
    },
    meta: LOCAL_ERROR_META,
  });
}

export const useAddGptSlot = () =>
  useSlotMutation(({ id, dto }: { id: number; dto: CreateGptSlotDto }) =>
    gptAccountsApi.addSlot(id, dto),
  );

export const useUpdateGptSlot = () =>
  useSlotMutation(
    ({ id, slotId, dto }: { id: number; slotId: number; dto: UpdateGptSlotDto }) =>
      gptAccountsApi.updateSlot(id, slotId, dto),
  );

export const useRemoveGptSlot = () =>
  useSlotMutation(({ id, slotId }: { id: number; slotId: number }) =>
    gptAccountsApi.removeSlot(id, slotId),
  );

export const useBulkGptSlots = () =>
  useSlotMutation(({ id, count }: { id: number; count: number }) =>
    gptAccountsApi.bulkSlots(id, { count }),
  );

/** Force a fresh read of one account (e.g. after GPT_SLOT_PARTIALLY_ADDED). */
export function useRefreshGptAccount() {
  const qc = useQueryClient();
  return (id: number) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: queryKeys.gptAccounts.detail(id) }),
      qc.invalidateQueries({ queryKey: queryKeys.gptAccounts.lists() }),
      qc.invalidateQueries({ queryKey: queryKeys.shopCustomers.all }),
    ]);
}
