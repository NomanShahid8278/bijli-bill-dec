import type {
  ApiErrorBody,
  BatchJobResponse,
  BillExplanation,
  BillResponse,
  DatasetName,
  ExplanationLanguage,
  HealthResponse,
  QaEntry,
  ResultFileName,
  SampleBill,
} from '@bill-decoder/contracts';

/** An API failure with the server's error code (or a client-side code such as NETWORK). */
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly hint?: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError('NETWORK', 'Cannot reach the server. Is the API running (npm run dev)?');
  }
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON body (e.g. a proxy error page) — handled below.
  }
  if (!response.ok) {
    if (response.status === 413) throw new ApiError('TOO_LARGE', 'That file is too large. Upload an image under 15 MB.');
    const error = (body as ApiErrorBody | null)?.error;
    const fallback = response.status >= 500 && !body ? 'The API server is not responding.' : response.statusText;
    throw new ApiError(error?.code ?? `HTTP_${response.status}`, error?.message ?? fallback, error?.hint, response.status);
  }
  return body as T;
}

const postJson = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** Typed client for every API endpoint (request/response types come from @bill-decoder/contracts). */
export const apiClient = {
  getHealth: () => request<HealthResponse>('/health'),
  listSamples: () => request<SampleBill[]>('/samples'),
  analyzeSample: (sample: SampleBill) => request<BillResponse>(`/samples/${sample.set}/${encodeURIComponent(sample.name)}/analyze`, { method: 'POST' }),

  listBills: () => request<BillResponse[]>('/bills'),
  getBill: (id: string) => request<BillResponse>(`/bills/${id}`),
  uploadBill: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<BillResponse>('/bills', { method: 'POST', body: form });
  },
  retryBill: (id: string) => request<BillResponse>(`/bills/${id}/retry`, { method: 'POST' }),
  deleteBill: (id: string) => request<{ ok: boolean }>(`/bills/${id}`, { method: 'DELETE' }),
  askQuestion: (id: string, question: string) => request<QaEntry>(`/bills/${id}/ask`, postJson({ question })),
  explainBill: (id: string, lang: ExplanationLanguage) => request<BillExplanation>(`/bills/${id}/explain`, postJson({ lang })),

  startBatch: (set: DatasetName) => request<BatchJobResponse>('/batch', postJson({ set })),
  getLatestBatch: () => request<BatchJobResponse | null>('/batch/latest'),
  resultFileUrl: (set: DatasetName, name: ResultFileName) => `/api/batch/files/${set}/${name}`,
};
