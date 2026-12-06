import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export const useHealth = () => useQuery({ queryKey: ['health'], queryFn: apiClient.getHealth, refetchInterval: 15_000, retry: false });
