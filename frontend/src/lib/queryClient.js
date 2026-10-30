import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const status = error.response?.status;
        return error.code !== 'ERR_CANCELED' && (!status || status >= 500) && failureCount < 1;
      },
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});
