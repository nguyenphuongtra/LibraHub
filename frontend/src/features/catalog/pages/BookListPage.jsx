import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../../../components/common/PageContainer';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { BookOpenIcon, CloseIcon } from '../../../components/ui/icons';
import { useActiveReservationBookIds, useReserveBook } from '../../reservations/hooks/useReservations';
import { useAuth } from '../../../hooks/useAuth';
import ActiveFilters from '../components/ActiveFilters';
import BookCard from '../components/BookCard';
import BookCardSkeleton from '../components/BookCardSkeleton';
import BookFilter from '../components/BookFilter';
import CatalogSearchBar from '../components/CatalogSearchBar';
import ResultsToolbar from '../components/ResultsToolbar';
import { useCatalog } from '../hooks/useCatalog';
import { useCatalogParams } from '../hooks/useCatalogParams';
import {
  PAGE_SIZES,
  SORT_OPTIONS,
  buildActiveChips,
  buildFacets,
  countActiveFilters,
  filterBooks,
  paginate,
  sortBooks,
} from '../utils/catalogQuery';
import styles from './BookListPage.module.css';

export default function BookListPage() {
  const { params, update, resetFilters, clearAll } = useCatalogParams();
  const { books, capabilities, isGuest, isPending, error, refetch } = useCatalog();
  const { isAuthenticated } = useAuth();
  const reservedQuery = useActiveReservationBookIds();
  const reserve = useReserveBook();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    document.title = 'Danh mục sách · Thư viện thành phố';
  }, []);

  const facets = useMemo(() => buildFacets(books, params, capabilities), [books, params, capabilities]);
  const filtered = useMemo(
    () => sortBooks(filterBooks(books, params, capabilities), params.sort, params.keyword),
    [books, params, capabilities],
  );
  const pageData = useMemo(() => paginate(filtered, params.page, params.pageSize), [filtered, params.page, params.pageSize]);
  const chips = useMemo(() => buildActiveChips(params, facets, capabilities), [params, facets, capabilities]);
  const activeFilterCount = countActiveFilters(params, facets.yearBounds);
  const sortOptions = capabilities.hasRatings ? SORT_OPTIONS : SORT_OPTIONS.filter((option) => option.value !== 'rating');
  const reservedIds = reservedQuery.data;

  const closeFilters = useCallback(() => setFiltersOpen(false), []);

  function goToPage(page) {
    update({ page }, { replace: false, keepPage: true });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function handleReserve(book) {
    setNotice(null);
    reserve.mutate(
      { bookId: book.id },
      {
        onSuccess: (reservation) => {
          const position = reservation?.queuePosition;
          setNotice(
            `Đã đặt trước “${book.title}”.${position ? ` Bạn đang ở vị trí số ${position} trong hàng chờ.` : ''}`,
          );
        },
      },
    );
  }

  const noBooksAtAll = !isPending && !error && books.length === 0;
  const noMatches = !isPending && !error && books.length > 0 && filtered.length === 0;

  return (
    <PageContainer className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Danh mục sách</span>
      </nav>
      <h1 className={styles.heading}>Danh mục sách</h1>

      <CatalogSearchBar
        keyword={params.keyword}
        categories={facets.categories}
        selectedCategories={params.categories}
        onSearch={(keyword) => update({ keyword }, { replace: false })}
        onCategoryChange={(categories) => update({ categories })}
      />

      <div className={styles.layout}>
        <BookFilter
          facets={facets}
          filters={params}
          capabilities={capabilities}
          isGuest={isGuest}
          loading={isPending && !error}
          open={filtersOpen}
          onClose={closeFilters}
          onChange={update}
          onReset={resetFilters}
        />

        <section className={styles.results} ref={resultsRef} aria-label="Kết quả tìm kiếm">
          <ResultsToolbar
            total={filtered.length}
            loading={isPending && !error}
            sort={params.sort}
            sortOptions={sortOptions}
            view={params.view}
            activeFilterCount={activeFilterCount}
            onSortChange={(sort) => update({ sort })}
            onViewChange={(view) => update({ view }, { keepPage: true })}
            onOpenFilters={() => setFiltersOpen(true)}
          />

          {!isPending && !error && (
            <ActiveFilters
              chips={chips}
              onRemove={(chip) => update(chip.patch)}
              onClearAll={clearAll}
            />
          )}

          {notice && (
            <div className={styles.notice} role="status">
              <p>
                {notice} <Link to="/reservations">Xem danh sách đặt trước</Link>
              </p>
              <button type="button" className={styles.noticeClose} onClick={() => setNotice(null)} aria-label="Đóng thông báo">
                <CloseIcon size={16} />
              </button>
            </div>
          )}
          <ApiError error={reserve.error} />

          {error && <ApiError error={error} onRetry={() => refetch()} />}

          {isPending && !error && (
            <ul className={params.view === 'list' ? `${styles.items} ${styles.itemsList}` : `${styles.items} ${styles.itemsGrid}`} aria-busy="true">
              {Array.from({ length: params.pageSize }, (_, index) => (
                <BookCardSkeleton key={index} view={params.view} />
              ))}
            </ul>
          )}

          {noBooksAtAll && (
            <EmptyState
              className={styles.empty}
              icon={<span className={styles.emptyIcon}><BookOpenIcon size={22} /></span>}
              title="Thư viện chưa có sách"
              description="Danh mục sẽ hiển thị ở đây khi thủ thư thêm sách mới."
            />
          )}

          {noMatches && (
            <EmptyState
              className={styles.empty}
              icon={<span className={styles.emptyIcon}><BookOpenIcon size={22} /></span>}
              title="Không tìm thấy sách phù hợp"
              description="Hãy thử từ khóa khác hoặc bỏ bớt bộ lọc để khám phá thêm sách trong thư viện."
              action={
                <button type="button" className={styles.emptyAction} onClick={clearAll}>
                  <CloseIcon size={16} />
                  Xóa bộ lọc
                </button>
              }
            />
          )}

          {!isPending && !error && pageData.items.length > 0 && (
            <>
              <ul className={params.view === 'list' ? `${styles.items} ${styles.itemsList}` : `${styles.items} ${styles.itemsGrid}`}>
                {pageData.items.map((book) => {
                  const stock = book.stock;
                  return (
                    <BookCard
                      key={book.id}
                      book={book}
                      view={params.view}
                      showRating={capabilities.hasRatings}
                      canReserve={isAuthenticated && Boolean(stock) && stock.total > 0 && stock.available === 0}
                      reserved={Boolean(reservedIds?.has(book.id))}
                      reserving={reserve.isPending && reserve.variables?.bookId === book.id}
                      onReserve={handleReserve}
                    />
                  );
                })}
              </ul>
              <Pagination
                page={pageData.page}
                pageCount={pageData.pageCount}
                from={pageData.from}
                to={pageData.to}
                total={pageData.total}
                pageSize={params.pageSize}
                pageSizes={PAGE_SIZES}
                onPageChange={goToPage}
                onPageSizeChange={(size) => update({ pageSize: size })}
              />
            </>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
