import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '../api/categoriesApi';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => categoriesApi.getAll({ signal }),
  });
}

export function useCategory(id) {
  return useQuery({
    queryKey: ['categories', 'detail', id],
    queryFn: ({ signal }) => categoriesApi.getById(id, { signal }),
    enabled: Boolean(id),
  });
}
