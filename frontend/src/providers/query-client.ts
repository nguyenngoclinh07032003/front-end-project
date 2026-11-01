import React from 'react';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { RiErrorWarningFill } from '@remixicon/react';
import { toast } from 'sonner';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { parseApiError } from '@/lib/api-error';

/**
 * Typed `meta` for queries & mutations.
 * - handleErrorLocally: the component renders its own error UI (field errors, inline panel...),
 *   so the global toast must NOT fire (prevents double error messages).
 */
declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { handleErrorLocally?: boolean } & Record<string, unknown>;
    mutationMeta: { handleErrorLocally?: boolean } & Record<string, unknown>;
  }
}

function showErrorToast(message: string) {
  toast.custom(
    () =>
      React.createElement(
        Alert,
        { variant: 'mono', icon: 'destructive', close: false },
        React.createElement(
          AlertIcon,
          null,
          React.createElement(RiErrorWarningFill),
        ),
        React.createElement(AlertTitle, null, message),
      ),
    {
      position: 'top-center',
    },
  );
}

/**
 * Global QueryClient singleton.
 * Shared across the entire application to ensure cache clearing on logout/login affects all components.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.meta?.handleErrorLocally) return;
      showErrorToast(parseApiError(error).message);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.handleErrorLocally) return;
      showErrorToast(parseApiError(error).message);
    },
  }),
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

/*
 * Cache invalidation is explicit: each feature's `api/*.mutations.ts` declares which
 * resources it affects via `useInvalidate()` + `queryKeys` (see src/lib/query-keys.ts).
 */
