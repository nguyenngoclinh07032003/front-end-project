import { hrmss } from '@/lib/axios.config';
import type {
  ExtensionDecisionPayload,
  ExtensionDecisionResponse,
  ExtensionListParams,
  ExtensionListResponse,
} from '../types/extension.types';

export const extensionsApi = {
  list: (params: ExtensionListParams = {}, signal?: AbortSignal) => {
    const cleanParams: Record<string, unknown> = {
      page: params.page && params.page >= 1 ? params.page : 1,
      limit: params.limit && params.limit >= 1 ? params.limit : 10,
    };
    if (params.status && params.status !== 'ALL') cleanParams.status = params.status;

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
