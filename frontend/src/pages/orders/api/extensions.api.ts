import { hrmss } from '@/lib/axios.config';
import type {
  ExtensionDecisionPayload,
  ExtensionDecisionResponse,
  ExtensionListParams,
  ExtensionListResponse,
} from '../types/extension.types';

export const extensionsApi = {
  list: (params: ExtensionListParams = {}, signal?: AbortSignal) => {
    const cleanParams: Record<string, unknown> = {};
    if (params.status && params.status !== 'ALL') cleanParams.status = params.status;
    if (params.page && params.page >= 1) cleanParams.page = params.page;
    if (params.limit && params.limit >= 1) cleanParams.limit = params.limit;

    return hrmss.get<ExtensionListResponse>('/office/requests/extensions', {
      params: cleanParams,
      signal,
    });
  },

  decide: (requestId: number | string, payload: ExtensionDecisionPayload) => {
    return hrmss.post<ExtensionDecisionResponse>(
      `/office/requests/${requestId}/extension-decision`,
      payload,
    );
  },
};
