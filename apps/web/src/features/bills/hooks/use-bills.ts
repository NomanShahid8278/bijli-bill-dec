import type { BillResponse, SampleBill } from '@bill-decoder/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { showErrorToast } from '@/lib/notifications';
import { navigate, routes } from '@/lib/router';

export const billQueryKeys = {
  all: ['bills'] as const,
  detail: (billId: string) => ['bills', billId] as const,
  explanation: (billId: string, language: string) => ['bills', billId, 'explanation', language] as const,
  samples: ['samples'] as const,
};

/** Recent bills; polls while any bill is still being analysed. */
export const useBills = () =>
  useQuery({
    queryKey: billQueryKeys.all,
    queryFn: apiClient.listBills,
    refetchInterval: (query) => (query.state.data?.some((bill) => bill.status === 'processing') ? 2000 : false),
  });

/** One bill; polls until its analysis finishes. */
export const useBill = (billId?: string) =>
  useQuery({
    queryKey: billQueryKeys.detail(billId ?? ''),
    queryFn: () => apiClient.getBill(billId!),
    enabled: Boolean(billId),
    refetchInterval: (query) => (query.state.data?.status === 'processing' ? 1500 : false),
  });

export const useSamples = () => useQuery({ queryKey: billQueryKeys.samples, queryFn: apiClient.listSamples, staleTime: Infinity });

/** Uploads a file or starts a sample, then opens the bill page. */
export function useAnalyzeBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: File | SampleBill) => (input instanceof File ? apiClient.uploadBill(input) : apiClient.analyzeSample(input)),
    onSuccess: (bill) => {
      queryClient.setQueryData(billQueryKeys.detail(bill.id), bill);
      void queryClient.invalidateQueries({ queryKey: billQueryKeys.all });
      navigate(routes.bill(bill.id));
    },
    onError: showErrorToast,
  });
}

export function useRetryBill(billId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.retryBill(billId),
    onSuccess: (bill) => {
      queryClient.setQueryData(billQueryKeys.detail(billId), bill);
      void queryClient.invalidateQueries({ queryKey: billQueryKeys.all });
    },
    onError: showErrorToast,
  });
}

export function useDeleteBill(billId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.deleteBill(billId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: billQueryKeys.all });
      navigate(routes.home());
    },
    onError: showErrorToast,
  });
}

/** Asks a question and appends the answer to the cached bill. */
export function useAskQuestion(billId: string, callbacks: { onStart?: (question: string) => void; onFail?: (question: string) => void; onSettled?: () => void }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (question: string) => apiClient.askQuestion(billId, question),
    onMutate: (question) => callbacks.onStart?.(question),
    onSuccess: (entry) =>
      queryClient.setQueryData<BillResponse>(billQueryKeys.detail(billId), (bill) => (bill ? { ...bill, qa: [...(bill.qa ?? []), entry] } : bill)),
    onError: (error, question) => {
      showErrorToast(error);
      callbacks.onFail?.(question);
    },
    onSettled: () => callbacks.onSettled?.(),
  });
}
