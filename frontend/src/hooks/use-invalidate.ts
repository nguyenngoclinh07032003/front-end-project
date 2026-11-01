import { QueryKey, useQueryClient } from '@tanstack/react-query';

/**
 * Returns a function that invalidates several query keys at once.
 * Used by feature mutation hooks to declare which resources a change affects.
 *
 * @example
 * const invalidate = useInvalidate();
 * useMutation({ ..., onSuccess: () => invalidate(queryKeys.users.all, queryKeys.positions.all) });
 */
export function useInvalidate() {
  const queryClient = useQueryClient();
  return (...keys: QueryKey[]) =>
    Promise.all(
      keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

/** Meta for mutations whose dialogs render their own error UI (no global toast). */
export const LOCAL_ERROR_META = { handleErrorLocally: true } as const;
