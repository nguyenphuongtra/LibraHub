import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FILTER_KEYS, parseCatalogParams, serializeCatalogParams } from '../utils/catalogQuery';

const EMPTY_FILTERS = {
  categories: [],
  authors: [],
  publisher: '',
  yearFrom: null,
  yearTo: null,
  languages: [],
  stock: [],
  minRating: null,
};

/**
 * Toàn bộ trạng thái tìm kiếm / lọc / sắp xếp / phân trang nằm trên URL
 * để chia sẻ được link, F5 không mất bộ lọc và nút Back hoạt động đúng.
 */
export function useCatalogParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo(() => parseCatalogParams(searchParams), [searchParams]);

  const update = useCallback(
    (patch, { replace = true, keepPage = false } = {}) => {
      setSearchParams(
        (current) => {
          const next = { ...parseCatalogParams(current), ...patch };
          if (!keepPage && !('page' in patch)) next.page = 1;
          return serializeCatalogParams(next);
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // "Đặt lại" ở cột bộ lọc: giữ từ khóa tìm kiếm.
  const resetFilters = useCallback(() => update(EMPTY_FILTERS), [update]);
  // "Xóa tất cả" ở thanh chip: xóa cả từ khóa.
  const clearAll = useCallback(() => update({ ...EMPTY_FILTERS, keyword: '' }), [update]);

  return { params, update, resetFilters, clearAll, filterKeys: FILTER_KEYS };
}
