import { hrmss } from '@/lib/axios.config';
import {
  QuotePreviewInput,
  QuotePreviewResult,
  QuotePreviewResultSchema,
} from '@/schemas/quote-preview.schemas';

export const quotePreviewApi = {
  preview: async (
    data: QuotePreviewInput,
    signal?: AbortSignal,
  ): Promise<QuotePreviewResult> => {
    const raw = await hrmss.post<unknown>(
      '/customer/requests/quote-preview',
      data,
      { signal },
    );
    return QuotePreviewResultSchema.parse(raw);
  },
};

