import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCAL_ERROR_META } from '@/hooks/use-invalidate';
import { positionPoliciesApi } from './position-policies.api';
import type { CreatePositionPolicyDto, UpdatePositionPolicyDto } from '../types';

export function useCreatePositionPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreatePositionPolicyDto) => positionPoliciesApi.create(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'position-policies'] });
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'config'] });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdatePositionPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdatePositionPolicyDto }) =>
      positionPoliciesApi.update(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'position-policies'] });
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'config'] });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useDeletePositionPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => positionPoliciesApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'position-policies'] });
      void queryClient.invalidateQueries({ queryKey: ['salaries', 'config'] });
    },
    meta: LOCAL_ERROR_META,
  });
}
