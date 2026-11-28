import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { booksApi } from '../../catalog/api/booksApi';
import { bookCopiesApi } from '../../book-management/api/bookCopiesApi';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import EmptyState from '../../../components/common/EmptyState';
import styles from './ManagementPages.module.css';

const money = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`;
const statusLabel = { Available: 'Sẵn sàng', Borrowed: 'Đang mượn', Reserved: 'Đang giữ', Damaged: 'Hư hỏng', Lost: 'Mất' };
export default function InventoryReportPage() {
  const [keyword, setKeyword] = useState(''); const [status, setStatus] = useState(''); const [locationId, setLocationId] = useState(''); const [copyPage, setCopyPage] = useState(1); const [bookPage, setBookPage] = useState(1); const pageSize = 25;
  const booksQuery = useQuery({ queryKey: ['management', 'inventory-report', 'books', bookPage], queryFn: ({ signal }) => booksApi.getAll({ page: bookPage, pageSize, sortBy: 'title', sortDirection: 'asc' }, { signal }) });
  const copiesQuery = useQuery({ queryKey: ['management', 'inventory-report', 'copies', keyword, status, locationId, copyPage], queryFn: ({ signal }) => bookCopiesApi.getAll({ keyword: keyword || undefined, status: status || undefined, locationId: locationId || undefined, page: copyPage, pageSize }, { signal }) });
  const summaryQuery = useQuery({ queryKey: ['management', 'inventory-report', 'summary', keyword, locationId], queryFn: async ({ signal }) => {
    const first = await bookCopiesApi.getAll({ keyword: keyword || undefined, locationId: locationId || undefined, page: 1, pageSize: 100 }, { signal });
    const all = [...(first.items ?? [])];
    for (let nextPage = 2; nextPage <= (first.totalPages ?? 1); nextPage++) {
      const result = await bookCopiesApi.getAll({ keyword: keyword || undefined, locationId: locationId || undefined, page: nextPage, pageSize: 100 }, { signal });
      all.push(...(result.items ?? []));
    }
    return { total: first.totalCount ?? all.length, copies: all };
  } });
  const locationsQuery = useQuery({ queryKey: ['management', 'locations'], queryFn: ({ signal }) => locationsApi.getAll({ signal }) });
  const copies = copiesQuery.data?.items ?? []; const copyTotal = copiesQuery.data?.totalCount ?? 0; const copyPages = copiesQuery.data?.totalPages ?? 1;
  const bookItems = booksQuery.data?.items ?? []; const bookTotal = booksQuery.data?.totalCount ?? 0;
  const summary = useMemo(() => { const all = summaryQuery.data?.copies ?? []; return { available: all.filter((copy) => copy.status === 'Available').length, borrowed: all.filter((copy) => copy.status === 'Borrowed').length, reserved: all.filter((copy) => copy.status === 'Reserved').length, exceptions: all.filter((copy) => ['Damaged', 'Lost'].includes(copy.status)).length }; }, [summaryQuery.data]);
  const loading = booksQuery.isPending || copiesQuery.isPending || locationsQuery.isPending || summaryQuery.isPending;
  const error = booksQuery.error || copiesQuery.error || locationsQuery.error || summaryQuery.error;
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>BÁO CÁO KHO</span><h1>Tồn kho thư viện</h1><p>Đối chiếu số đầu sách với từng bản sao vật lý và tình trạng lưu thông.</p></div><button className={styles.quietButton} onClick={() => { booksQuery.refetch(); copiesQuery.refetch(); locationsQuery.refetch(); summaryQuery.refetch(); }}>Làm mới</button></header>
    <div className={styles.summary}><article className={styles.metric}><small>Đầu sách trong danh mục</small><strong>{bookTotal.toLocaleString('vi-VN')}</strong></article><article className={styles.metric}><small>Bản sao theo bộ lọc</small><strong>{summaryQuery.data?.total?.toLocaleString('vi-VN') ?? 0}</strong></article><article className={styles.metric}><small>Sẵn sàng theo bộ lọc</small><strong>{summary.available.toLocaleString('vi-VN')}</strong></article><article className={styles.metric}><small>Đang mượn theo bộ lọc</small><strong>{summary.borrowed.toLocaleString('vi-VN')}</strong></article><article className={styles.metric}><small>Hư hỏng / mất theo bộ lọc</small><strong>{summary.exceptions.toLocaleString('vi-VN')}</strong></article></div>
    <section className={styles.filters} aria-label="Lọc tồn kho"><label className={`${styles.field} ${styles.search}`}>Tìm theo mã bản sao<input type="search" value={keyword} onChange={(event) => { setKeyword(event.target.value.trim()); setCopyPage(1); }} placeholder="Mã bản sao" /></label><label className={styles.field}>Trạng thái<select value={status} onChange={(event) => { setStatus(event.target.value); setCopyPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className={styles.field}>Vị trí<select value={locationId} onChange={(event) => { setLocationId(event.target.value); setCopyPage(1); }}><option value="">Tất cả vị trí</option>{(locationsQuery.data ?? []).map((location) => <option key={location.id} value={location.id}>{location.code}</option>)}</select></label></section>
    {error ? <div className={styles.error}>Không tải đủ số liệu tồn kho. Hãy thử làm mới.</div> : loading ? <div className={styles.loading}>Đang tổng hợp tồn kho…</div> : <>
      {bookItems.length > 0 && <><section className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Tổng quan đầu sách (trang {bookPage})</th><th>ISBN</th><th>Năm xuất bản</th><th>Tổng bản sao</th><th>Sẵn sàng</th><th>Nhà xuất bản</th></tr></thead><tbody>{bookItems.map((book) => <tr key={book.id}><td><strong>{book.title}</strong></td><td>{book.isbn}</td><td>{book.publicationYear}</td><td>{book.totalCopies}</td><td>{book.availableCopies}</td><td>{book.publisherName || 'Chưa xác định'}</td></tr>)}</tbody></table></section><div className={styles.actions} style={{ justifyContent: 'flex-end' }}><button className={styles.quietButton} disabled={bookPage <= 1} onClick={() => setBookPage((current) => current - 1)}>Đầu sách trước</button><span className={styles.badge}>Trang {bookPage} / {Math.max(1, booksQuery.data?.totalPages ?? 1)}</span><button className={styles.quietButton} disabled={bookPage >= (booksQuery.data?.totalPages ?? 1)} onClick={() => setBookPage((current) => current + 1)}>Đầu sách tiếp</button></div></>}
      <div className={styles.panel} style={{ justifyContent: 'space-between' }}><strong>Bản sao vật lý ({copyTotal.toLocaleString('vi-VN')})</strong><div className={styles.actions}><button className={styles.quietButton} disabled={copyPage <= 1} onClick={() => setCopyPage((current) => current - 1)}>Trước</button><span className={styles.badge}>Trang {copyPage} / {Math.max(1, copyPages)}</span><button className={styles.quietButton} disabled={copyPage >= copyPages} onClick={() => setCopyPage((current) => current + 1)}>Sau</button></div></div>
      {copies.length === 0 ? <EmptyState title="Không có bản sao phù hợp" description="Thử bỏ bớt bộ lọc hoặc thay từ khóa tìm kiếm." /> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Mã bản sao</th><th>Đầu sách</th><th>Vị trí</th><th>Trạng thái</th><th>Tình trạng</th><th>Giá nhập</th><th>Ngày nhập</th></tr></thead><tbody>{copies.map((copy) => <tr key={copy.id}><td><strong>{copy.copyCode}</strong></td><td>{copy.bookTitle || '—'}</td><td>{copy.locationCode || 'Chưa gán'}</td><td><span className={`${styles.badge} ${copy.status === 'Available' ? styles.good : ['Lost', 'Damaged'].includes(copy.status) ? styles.bad : styles.warn}`}>{statusLabel[copy.status] || copy.status}</span></td><td>{copy.condition || '—'}</td><td>{money(copy.price)}</td><td>{copy.acquisitionDate || '—'}</td></tr>)}</tbody></table></div>}
    </>}
  </main>;
}
