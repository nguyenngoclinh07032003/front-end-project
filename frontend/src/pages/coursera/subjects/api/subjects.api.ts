import { api } from '@/lib/axios.config';
import type {
  CreateSubjectDto,
  ImportConfirmResponse,
  ImportPreviewResponse,
  SubjectFilterParams,
  SubjectItem,
  SubjectListResponse,
  UpdateSubjectDto,
} from '../types';

/** Pure HTTP layer for Coursera subjects (courses). */
export const subjectsApi = {
  list: (params: Partial<SubjectFilterParams> | Record<string, unknown>, signal?: AbortSignal) =>
    api.get<SubjectListResponse>('/coursera/subjects', { params, signal }),

  /** 409 DUPLICATE_RESOURCE (code) */
  create: (dto: CreateSubjectDto) => api.post<SubjectItem>('/coursera/subjects', dto),

  update: (id: number, dto: UpdateSubjectDto) =>
    api.patch<SubjectItem>(`/coursera/subjects/${id}`, dto),

  /** 422 COURSE_HAS_ORDERS */
  remove: (id: number) => api.delete<void>(`/coursera/subjects/${id}`),

  importPreview: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<ImportPreviewResponse>('/coursera/subjects/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /** 410/422 IMPORT_EXPIRED */
  importConfirm: (importId: string) =>
    api.post<ImportConfirmResponse>('/coursera/subjects/import/confirm', { importId }),
};
