import type { DatasetName } from '@bill-decoder/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { showErrorToast } from '@/lib/notifications';

const latestJobKey = ['batch', 'latest'] as const;

/** The most recent CSV-generation job; polls while it is running. */
export const useLatestBatchJob = () =>
  useQuery({
    queryKey: latestJobKey,
    queryFn: apiClient.getLatestBatch,
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 1500 : false),
  });

export function useStartBatchJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (set: DatasetName) => apiClient.startBatch(set),
    onSuccess: (job) => queryClient.setQueryData(latestJobKey, job),
    onError: showErrorToast,
  });
}
