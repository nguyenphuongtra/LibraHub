import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { borrowingsApi } from '../../circulation/api/borrowingsApi';
import styles from './BorrowingsManagementPage.module.css';

const PAGE_SIZE = 12;
const dateOnly = (value) => String(value || '').slice(0, 10);
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const formatDate = (value) => value
  ? new Date(dateOnly(value) + 'T12:00:00').toLocaleDateString('vi-VN')
  : '—';
const formatDateTime = (value) => value
  ? new Date(value).toLocaleString('vi-VN')
  : '—';
const statusLabels = {
  Borrowed: 'Đang mượn',
  PartiallyReturned: 'Trả một phần',
  Returned: 'Đã trả',
};

async function fetchAllBorrowings(signal) {
  const first = await borrowingsApi.getAll({ page: 1, pageSize: 50 }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages || 1); page += 1) {
    pages.push(await borrowingsApi.getAll({ page, pageSize: 50 }, { signal }));
  }
  return pages.flatMap((result) => result.items || []);
}

function BorrowingDetailDialog({ borrowing, onClose }) {
  const details = borrowing.details || [];
  return (
    <div className={styles.backdrop} onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="borrowing-detail-title">
        <header className={styles.dialogHead}>
          <div>
            <span className={styles.eyebrow}>CHI TIẾT PHIẾU MƯỢN</span>
            <h2 id="borrowing-detail-title">Phiếu {String(borrowing.id).slice(0, 8).toUpperCase()}</h2>
          </div>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Đóng">×</button>
        </header>
        <div className={styles.detailFacts}>
          <div><span>Độc giả</span><strong>{borrowing.borrowerName || String(borrowing.userId)}</strong></div>
          <div><span>Ngày lập phiếu</span><strong>{formatDateTime(borrowing.borrowDate)}</strong></div>
          <div><span>Thủ thư lập phiếu</span><strong>{String(borrowing.librarianId || '—').slice(0, 8).toUpperCase()}</strong></div>
          <div><span>Trạng thái phiếu</span><strong>{statusLabels[borrowing.status] || borrowing.status || '—'}</strong></div>
        </div>
        <div className={styles.detailList}>
          <div className={styles.detailListHead}><strong>Các bản sao trong phiếu</strong><span>{details.length} bản</span></div>
          {details.map((detail) => {
            const returned = Boolean(detail.returnDate);
            const overdue = !returned && dateOnly(detail.dueDate) < today();
            return (
              <article className={styles.detailItem} key={detail.id}>
                <div className={styles.detailTitle}>
                  <strong>{detail.bookTitle || 'Đầu sách'}</strong>
                  <span className={returned ? styles.returnedBadge : overdue ? styles.overdueBadge : styles.borrowedBadge}>
                    {returned ? 'Đã trả' : overdue ? 'Quá hạn' : 'Đang mượn'}
                  </span>
                </div>
                <div className={styles.detailMeta}>
                  <span>Mã bản sao <b>{detail.copyCode || '—'}</b></span>
                  <span>Hạn trả <b>{formatDate(detail.dueDate)}</b></span>
                  <span>Ngày trả <b>{formatDateTime(detail.returnDate)}</b></span>
                  <span>Tình trạng lúc mượn <b>{detail.conditionOnBorrow || '—'}</b></span>
                  <span>Tình trạng lúc trả <b>{detail.conditionOnReturn || 'Chưa trả'}</b></span>
                  <span>Gia hạn <b>{detail.renewalCount || 0} lần</b></span>
                </div>
                {detail.pendingFineAssessmentIds?.length > 0 && (
                  <p className={styles.pendingNote}>Có {detail.pendingFineAssessmentIds.length} khoản đánh giá phí đang chờ xử lý.</p>
                )}
                {detail.returnNote && <p className={styles.returnNote}>Ghi chú trả: {detail.returnNote}</p>}
              </article>
            );
          })}
        </div>
        {borrowing.note && <p className={styles.borrowingNote}><strong>Ghi chú:</strong> {borrowing.note}</p>}
        <footer className={styles.dialogActions}>
          <button type="button" className={styles.primaryButton} onClick={onClose}>Đóng chi tiết</button>
        </footer>
      </section>
    </div>
  );
}

export default function BorrowingsManagementPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const borrowingsQuery = useQuery({
    queryKey: ['management', 'borrowings', 'all-pages'],
    queryFn: ({ signal }) => fetchAllBorrowings(signal),
  });

  const borrowings = borrowingsQuery.data || [];
  const stats = useMemo(() => {
    const allDetails = borrowings.flatMap((item) => item.details || []);
    return {
      total: borrowings.length,
      open: borrowings.filter((item) => (item.details || []).some((detail) => !detail.returnDate)).length,
      overdue: allDetails.filter((detail) => !detail.returnDate && dateOnly(detail.dueDate) < today()).length,
      returned: allDetails.filter((detail) => Boolean(detail.returnDate)).length,
    };
  }, [borrowings]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('vi-VN');
    return borrowings.filter((borrowing) => {
      const details = borrowing.details || [];
      const hasOpen = details.some((detail) => !detail.returnDate);
      const hasOverdue = details.some((detail) => !detail.returnDate && dateOnly(detail.dueDate) < today());
      if (filter === 'open' && !hasOpen) return false;
      if (filter === 'returned' && hasOpen) return false;
      if (filter === 'overdue' && !hasOverdue) return false;
      if (!term) return true;
      const searchable = [
        borrowing.id,
        borrowing.borrowerName,
        borrowing.userId,
        borrowing.status,
        ...details.flatMap((detail) => [detail.bookTitle, detail.copyCode]),
      ].join(' ').toLocaleLowerCase('vi-VN');
      return searchable.includes(term);
    }).sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
  }, [borrowings, filter, search]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <main className={styles.page}>
      <header className={styles.pageHead}>
        <div>
          <span className={styles.eyebrow}>LƯU THÔNG · LỊCH SỬ GIAO DỊCH</span>
          <h1>Phiếu mượn</h1>
          <p>Tra cứu toàn bộ phiếu, tình trạng từng bản sao và lịch sử nhận trả.</p>
        </div>
        <span className={styles.totalPill}>{borrowingsQuery.isPending ? 'Đang tải…' : stats.total + ' phiếu'}</span>
      </header>

      <section className={styles.stats} aria-label="Thống kê phiếu mượn" aria-busy={borrowingsQuery.isPending}>
        <article><span>Tổng phiếu</span><strong>{borrowingsQuery.isPending ? '—' : stats.total}</strong><small>lượt mượn</small></article>
        <article><span>Còn bản chưa trả</span><strong>{borrowingsQuery.isPending ? '—' : stats.open}</strong><small>phiếu đang mở</small></article>
        <article><span>Bản quá hạn</span><strong className={styles.redNumber}>{borrowingsQuery.isPending ? '—' : stats.overdue}</strong><small>bản sao</small></article>
        <article><span>Đã nhận trả</span><strong>{borrowingsQuery.isPending ? '—' : stats.returned}</strong><small>bản sao</small></article>
      </section>

      <section className={styles.listPanel} aria-label="Danh sách phiếu mượn">
        <div className={styles.filters}>
          <label className={styles.searchField}>Tìm kiếm
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Mã phiếu, độc giả, tên sách hoặc mã bản sao" />
          </label>
          <label className={styles.filterField}>Trạng thái
            <select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}>
              <option value="all">Tất cả phiếu</option>
              <option value="open">Còn bản chưa trả</option>
              <option value="overdue">Có bản quá hạn</option>
              <option value="returned">Đã trả toàn bộ</option>
            </select>
          </label>
        </div>

        {borrowingsQuery.error && <ApiError error={borrowingsQuery.error} onRetry={() => borrowingsQuery.refetch()} />}
        {borrowingsQuery.isPending && <div className={styles.loading} role="status">Đang tải lịch sử phiếu mượn…</div>}
        {!borrowingsQuery.isPending && !borrowingsQuery.error && filtered.length === 0 && (
          <EmptyState title="Không có phiếu mượn phù hợp" description="Thay đổi từ khóa hoặc bộ lọc để xem các phiếu khác." />
        )}
        {!borrowingsQuery.isPending && !borrowingsQuery.error && filtered.length > 0 && (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>Mã phiếu</th><th>Độc giả</th><th>Ngày mượn</th><th>Hạn gần nhất</th><th>Bản sao</th><th>Trạng thái</th><th></th></tr></thead>
                <tbody>
                  {pageRows.map((borrowing) => {
                    const details = borrowing.details || [];
                    const openDetails = details.filter((detail) => !detail.returnDate);
                    const overdueCount = openDetails.filter((detail) => dateOnly(detail.dueDate) < today()).length;
                    const dueDates = openDetails.map((detail) => dateOnly(detail.dueDate)).filter(Boolean).sort();
                    const dueDate = dueDates[0] || borrowing.dueDate;
                    return (
                      <tr key={borrowing.id}>
                        <td><strong className={styles.code}>#{String(borrowing.id).slice(0, 8).toUpperCase()}</strong><small>{String(borrowing.id).toUpperCase()}</small></td>
                        <td><strong>{borrowing.borrowerName || 'Bạn đọc'}</strong><small>{String(borrowing.userId).slice(0, 8).toUpperCase()}</small></td>
                        <td>{formatDate(borrowing.borrowDate)}</td>
                        <td><span className={overdueCount ? styles.overdueText : ''}>{formatDate(dueDate)}</span></td>
                        <td>{details.length} bản <small>{openDetails.length} chưa trả · {details.length - openDetails.length} đã trả</small></td>
                        <td><span className={styles.statusBadge} data-status={borrowing.status}>{overdueCount ? 'Có bản quá hạn' : statusLabels[borrowing.status] || borrowing.status || '—'}</span></td>
                        <td><button type="button" className={styles.viewButton} onClick={() => setSelected(borrowing)}>Xem phiếu</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageCount={pageCount} from={(page - 1) * PAGE_SIZE + 1}
              to={Math.min(page * PAGE_SIZE, filtered.length)} total={filtered.length} pageSize={PAGE_SIZE}
              itemLabel="phiếu mượn" onPageChange={setPage} />
          </>
        )}
      </section>
      {selected && <BorrowingDetailDialog borrowing={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}
