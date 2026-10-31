import { api } from '@/lib/axios.config';
import type {
  CollaboratorItem,
  CollaboratorListResponse,
  CollaboratorOrderImportConfirmResponse,
  CollaboratorOrderImportPreviewResponse,
  CollaboratorOrderItem,
  CollaboratorOrderListResponse,
  CreateCollaboratorDto,
  CreateCollaboratorOrderDto,
  UpdateCollaboratorDto,
  UpdateCollaboratorOrderDto,
} from '../types';

type ListParams = object;

/** Pure HTTP layer for collaborators (CTV). */
export const collaboratorsApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    api.get<CollaboratorListResponse>('/collaborators', { params, signal }),

  detail: (id: number, signal?: AbortSignal) =>
    api.get<CollaboratorItem>(`/collaborators/${id}`, { signal }),

  /** 409 DUPLICATE_RESOURCE */
  create: (dto: CreateCollaboratorDto) => api.post<CollaboratorItem>('/collaborators', dto),

  /** COLLABORATOR_NOTHING_TO_UPDATE / 404 */
  update: (id: number, dto: UpdateCollaboratorDto) =>
    api.patch<CollaboratorItem>(`/collaborators/${id}`, dto),
};

/** Pure HTTP layer for collaborator orders. */
export const collaboratorOrdersApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    api.get<CollaboratorOrderListResponse>('/coursera/collaborator-orders', { params, signal }),

  /** COLLABORATOR_INACTIVE / ACCOUNT_PASSWORD_MISMATCH; may create a customer account */
  create: (dto: CreateCollaboratorOrderDto) =>
    api.post<CollaboratorOrderItem>('/coursera/collaborator-orders', dto),

  update: (id: number, dto: UpdateCollaboratorOrderDto) =>
    api.patch<CollaboratorOrderItem>(`/coursera/collaborator-orders/${id}`, dto),

  importPreview: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<CollaboratorOrderImportPreviewResponse>(
      '/coursera/collaborator-orders/import/preview',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  },

  /** IMPORT_EXPIRED when the ticket is stale/used */
  importConfirm: (importId: string) =>
    api.post<CollaboratorOrderImportConfirmResponse>(
      '/coursera/collaborator-orders/import/confirm',
      { importId },
    ),
};
