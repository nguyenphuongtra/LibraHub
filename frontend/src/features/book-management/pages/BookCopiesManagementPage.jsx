import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { booksApi } from '../../catalog/api/booksApi';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import { bookCopiesApi } from '../api/bookCopiesApi';
import BookCopyFormDialog from '../components/BookCopyFormDialog';
import { EditIcon } from '../../../components/ui/icons';
import styles from './BookManagement.module.css';

const PAGE_SIZES = [10, 20, 50];
const STATUS_LABELS = { Available: 'Sẵn sàng', Borrowed: 'Đang mượn', Reserved: 'Đang giữ', Damaged: 'Hư hỏng', Lost: 'Mất' };

export default function BookCopiesManagementPage() {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState('');
  const [bookSearch, setBookSearch] = useState('');
  const bookId = searchParams.get('bookId') || '';
  const [status, setStatus] = useState('');
  const [locationId, setLocationId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedCopy, setSelectedCopy] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => { document.title = 'Quản lý bản sao · LibraHub'; }, []);
  const filters = useMemo(() => ({ bookId: bookId || undefined, keyword: keyword || undefined,
    status: status || undefined, locationId: locationId || undefined, page, pageSize }),
  [bookId, keyword, status, locationId, page, pageSize]);
  const copiesQuery = useQuery({
    queryKey: ['management', 'book-copies', filters],
    queryFn: ({ signal }) => bookCopiesApi.getAll(filters, { signal }),
    placeholderData: (previous) => previous,
  });
  const booksQuery = useQuery({
    queryKey: ['management', 'copy-book-options', bookSearch],
    queryFn: ({ signal }) => booksApi.getAll({ keyword: bookSearch || undefined, page: 1, pageSize: 50 }, { signal }),
  });
  const selectedBookQuery = useQuery({
    queryKey: ['books', 'detail', bookId],
    queryFn: ({ signal }) => booksApi.getById(bookId, { signal }),
    enabled: Boolean(bookId),
  });
  const locationsQuery = useQuery({ queryKey: ['management', 'locations'], queryFn: ({ signal }) => locationsApi.getAll({ signal }) });
  const saveCopy = useMutation({
    mutationFn: (payload) => selectedCopy ? bookCopiesApi.update(selectedCopy.id, payload) : bookCopiesApi.create(payload),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['management', 'book-copies'] });
      await client.invalidateQueries({ queryKey: ['management', 'books'] });
      await client.invalidateQueries({ queryKey: ['books'] });
      setDialogOpen(false);
      setNotice(selectedCopy ? 'Đã cập nhật thông tin bản sao.' : 'Đã thêm bản sao vào kho.');
    },
  });

  const items = copiesQuery.data?.items ?? [];
  const total = copiesQuery.data?.totalCount ?? 0;
  const pageCount = copiesQuery.data?.totalPages ?? 0;
  const bookOptions = booksQuery.data?.items ?? [];
  const filterBookOptions = selectedBookQuery.data && !bookOptions.some((book) => book.id === selectedBookQuery.data.id)
    ? [selectedBookQuery.data, ...bookOptions]
    : bookOptions;
  const locationOptions = (locationsQuery.data ?? []).filter((location) => location.status);

  function setBookFilter(value) {
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('bookId', value); else next.delete('bookId');
    setSearchParams(next, { replace: true });
  }
  function openCreate() { saveCopy.reset(); setSelectedCopy(null); setDialogOpen(true); }
  function openEdit(copy) { saveCopy.reset(); setSelectedCopy(copy); setDialogOpen(true); }

  return <div className={styles.page}>
    <header className={styles.pageHeader}><div><span className={styles.eyebrow}>KHO THƯ VIỆN</span><h1>Quản lý bản sao</h1><p>Theo dõi từng bản vật lý, mã bản sao và vị trí lưu trữ.</p></div><button type="button" className={styles.primaryButton} onClick={openCreate}>＋ Thêm bản sao</button></header>
    {notice && <p className={styles.notice} role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Đóng thông báo">×</button></p>}
    <section className={styles.filterPanel} aria-label="Tìm kiếm và lọc bản sao">
      <label className={`${styles.filterField} ${styles.searchField}`}>Tìm theo mã bản sao<input type="search" value={keyword} onChange={(event) => { setKeyword(event.target.value.trim()); setPage(1); }} placeholder="Nhập mã bản sao" /></label>
      <label className={`${styles.filterField} ${styles.searchField}`}>Tìm đầu sách<input type="search" value={bookSearch} onChange={(event) => setBookSearch(event.target.value)} placeholder="Tên sách hoặc ISBN" /></label>
      <label className={styles.filterField}>Lọc theo sách<select value={bookId} onChange={(event) => setBookFilter(event.target.value)}><option value="">Tất cả đầu sách</option>{filterBookOptions.map((book) => <option key={book.id} value={book.id}>{book.title} · {book.isbn}</option>)}</select></label>
      <label className={styles.filterField}>Trạng thái<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className={styles.filterField}>Vị trí<select value={locationId} onChange={(event) => { setLocationId(event.target.value); setPage(1); }}><option value="">Tất cả vị trí</option>{locationOptions.map((location) => <option key={location.id} value={location.id}>{location.code}</option>)}</select></label>
    </section>
    {booksQuery.error || locationsQuery.error ? <ApiError error={booksQuery.error || locationsQuery.error} onRetry={() => { booksQuery.refetch(); locationsQuery.refetch(); }} /> : null}
    {copiesQuery.error ? <ApiError error={copiesQuery.error} onRetry={() => copiesQuery.refetch()} /> : copiesQuery.isPending ? <div className={styles.tableLoading} role="status" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}<span>Đang tải danh sách bản sao…</span></div> : items.length === 0 ? <EmptyState title={keyword || bookId || status || locationId ? 'Không tìm thấy bản sao phù hợp' : 'Kho chưa có bản sao'} description="Điều chỉnh bộ lọc hoặc thêm bản sao mới vào kho." action={<button type="button" className={styles.secondaryButton} onClick={openCreate}>Thêm bản sao</button>} /> : <>
      <div className={styles.tableSummary}>{total.toLocaleString('vi-VN')} bản sao</div>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Mã bản sao</th><th>Đầu sách</th><th>Vị trí</th><th>Trạng thái</th><th>Tình trạng</th><th>Ngày nhập</th><th>Thao tác</th></tr></thead><tbody>
        {items.map((copy) => <tr key={copy.id}><td><strong>{copy.copyCode || '—'}</strong></td><td><Link className={styles.bookTitle} to={`/management/books/${copy.bookId}`}>{copy.bookTitle || 'Đầu sách'}</Link></td><td>{copy.locationCode || '—'}</td><td><span className={styles.copyStatus} data-status={copy.status}>{STATUS_LABELS[copy.status] || copy.status || '—'}</span></td><td>{copy.condition || '—'}</td><td>{copy.acquisitionDate || '—'}</td><td><button type="button" className={styles.iconAction} onClick={() => openEdit(copy)} disabled={copy.status === 'Borrowed' || copy.status === 'Reserved'} aria-label={`Chỉnh sửa bản sao ${copy.copyCode || ''}`} title={copy.status === 'Borrowed' || copy.status === 'Reserved' ? 'Bản sao đang lưu thông' : 'Chỉnh sửa'}><EditIcon /></button></td></tr>)}
      </tbody></table></div>
      <Pagination page={page} pageCount={pageCount} from={(page - 1) * pageSize + 1} to={Math.min(page * pageSize, total)} total={total} pageSize={pageSize} pageSizes={PAGE_SIZES} itemLabel="bản sao" sizeLabel="bản sao / trang" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </>}
    {dialogOpen && <BookCopyFormDialog copy={selectedCopy} initialBookId={bookId} mutation={{ isPending: saveCopy.isPending, error: saveCopy.error, mutate: saveCopy.mutate }} onClose={() => setDialogOpen(false)} />}
  </div>;
}
