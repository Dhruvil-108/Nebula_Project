import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/adminApi';

export const currencyEngineKeys = {
  all: ['admin', 'currency'] as const,
  liveRate: (from: string, to: string) => [...currencyEngineKeys.all, 'liveRate', from, to] as const,
  supported: () => [...currencyEngineKeys.all, 'supported'] as const,
  history: () => [...currencyEngineKeys.all, 'history'] as const,
};

export const useLiveFxRate = (from: string, to: string) => {
  return useQuery({
    queryKey: currencyEngineKeys.liveRate(from, to),
    queryFn: () => adminApi.getLiveRate(from, to),
    enabled: !!from && !!to,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

export const useSupportedCurrencies = () => {
  return useQuery({
    queryKey: currencyEngineKeys.supported(),
    queryFn: () => adminApi.getSupportedCurrencies(),
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
};

export const useCurrencyMigrationHistory = () => {
  return useQuery({
    queryKey: currencyEngineKeys.history(),
    queryFn: () => adminApi.getCurrencyMigrationHistory(),
  });
};

export const useSimulateCurrencyConversion = () => {
  return useMutation({
    mutationFn: adminApi.simulateCurrencyConversion,
  });
};

export const useExecuteCurrencyConversion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminApi.executeCurrencyConversion,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
};

export const useRollbackCurrencyConversion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminApi.rollbackCurrencyConversion,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
};
