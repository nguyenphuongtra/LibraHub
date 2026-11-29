import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import { reservationsApi } from '../../reservations/api/reservationsApi';
import BorrowingCreateForm from '../components/BorrowingCreateForm';
import ReturnCopyDialog from '../components/ReturnCopyDialog';
import { useStaffBorrowings } from '../hooks/useStaffCirculation';
import styles from './StaffCirculationPage.module.css';

const PAGE_SIZE = 50;
const isOverdue = (detail) => !detail.returnDate && String(detail.dueDate).slice(0, 10) < new Date().toISOString().slice(0, 10);
const date = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : '—';

async function fetchBookReservations(bookId, signal) {
  const first = await reservationsApi.getAll({ bookId, page: 1, pageSize: PAGE_SIZE }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await reservationsApi.getAll({ bookId, page, pageSize: PAGE_SIZE }, { signal }));
  }
  return pages.flatMap((result) => result.items ?? []);
}

export default function StaffCirculationPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [returnTarget, setReturnTarget] = useState(null);
  const [recentReturnedBookId, setRecentReturnedBookId] = useState(null);
  const [message, setMessage] = useState('');
  const borrowings = useStaffBorrowings();
  const readyReservations = useQuery({
    queryKey: ['reservations', 'staff', 'by-book', recentReturnedBookId],
    queryFn: ({ signal }) => fetchBookReservations(recentReturnedBookId, signal),
    enabled: Boolean(recentReturnedBookId),
  });

  const outstanding = useMemo(() => (borrowings.data ?? []).flatMap((borrowing) =>
    (borrowing.details ?? []).filter((detail) => !detail.returnDate).map((detail) => ({ borrowing, detail }))), [borrowings.data]);
  const visibleItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return outstanding.filter(({ borrowing, detail }) => {
      if (filter === 'overdue' && !isOverdue(detail)) return false;
      if (filter === 'onTime' && isOverdue(detail)) return false;
      if (!term) return true;
      return [borrowing.id, borrowing.borrowerName, detail.bookTitle, detail.copyCode].some((value) => String(value ?? '').toLowerCase().includes(term));
    });
  }, [outstanding, search, filter]);
  const openLoans = new Set(outstanding.map(({ borrowing }) => borrowing.id)).size;
  const overdueCopies = outstanding.filter(({ detail }) => isOverdue(detail)).length;
  const readyItems = (readyReservations.data ?? []).filter((reservation) => reservation.status === 'ReadyForPickup');

  return <div className={styles.page}>
    <header className={styles.pageHead}><div><p className={styles.eyebrow}>NGHIỆP VỤ THƯ VIỆN · LƯU THÔNG</p><h1>Mượn và trả sách</h1><p>Tạo phiếu mượn theo policy của thư viện và ghi nhận trả từng bản sao.</p></div>
      <div className={styles.summary}><div><span>Phiếu còn sách</span><strong>{borrowings.isPending ? '—' : openLoans}</strong></div><div><span>Bản quá hạn</span><strong className={styles.overdueNumber}>{borrowings.isPending ? '—' : overdueCopies}</strong></div></div>
    </header>

    {message && <div className={styles.success} role="status">{message}<button type="button" onClick={() => setMessage('')} aria-label="Đóng thông báo">×</button></div>}
    <BorrowingCreateForm onCreated={(borrowing) => setMessage(`Đã tạo phiếu ${String(borrowing.id).slice(0, 8).toUpperCase()}. Hạn trả do Hệ thống tính theo policy.`)} />

    {recentReturnedBookId && <section className={styles.readyPanel} aria-labelledby="ready-reservations-heading">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>HÀNG ĐỢI ĐẶT TRƯỚC</p><h2 id="ready-reservations-heading">Phân bổ sau khi trả sách</h2></div><span className={styles.smallNote}>Đầu sách vừa trả</span></div>
      {readyReservations.isPending && <p className={styles.loading} role="status">Đang cập nhật trạng thái hàng đợi…</p>}
      {readyReservations.error && <ApiError error={readyReservations.error} onRetry={() => readyReservations.refetch()} />}
      {!readyReservations.isPending && !readyReservations.error && readyItems.length === 0 && <p className={styles.emptyQueue}>Hệ thống chưa phân bổ bản sao sẵn sàng nhận cho lượt đặt trước tiếp theo.</p>}
      {!readyReservations.isPending && !readyReservations.error && readyItems.map((reservation) => <article className={styles.readyReservation} key={reservation.id}><div><strong>{reservation.bookTitle || 'Đầu sách'}</strong><span>Bản sao {reservation.copyCode || reservation.bookCopyId}</span></div><span className={styles.readyBadge}>Sẵn sàng nhận</span><small>{reservation.pickupExpiresAt ? `Nhận trước ${new Date(reservation.pickupExpiresAt).toLocaleString('vi-VN')}` : 'Đã phân bổ bởi hệ thống'}</small></article>)}
    </section>}

    <section className={styles.openPanel} aria-labelledby="open-borrowings-heading">
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>THEO DÕI PHIẾU</p><h2 id="open-borrowings-heading">Các bản sao chưa trả</h2></div><span className={styles.smallNote}>{borrowings.isPending ? 'Đang tải…' : `${outstanding.length} bản`}</span></div>
      <div className={styles.filters}>
        <label className={styles.searchField} htmlFor="borrowing-search">Tìm kiếm<input id="borrowing-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Mã phiếu, độc giả, tên sách, mã bản sao" /></label>
        <label className={styles.filterField} htmlFor="borrowing-status-filter">Lọc<select id="borrowing-status-filter" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Tất cả bản chưa trả</option><option value="onTime">Chưa quá hạn</option><option value="overdue">Quá hạn</option></select></label>
      </div>
      {borrowings.error && <ApiError error={borrowings.error} onRetry={() => borrowings.refetch()} />}
      {borrowings.isPending && <div className={styles.skeletonList} role="status" aria-label="Đang tải phiếu mượn">{[0, 1, 2].map((item) => <div className={styles.skeleton} key={item}><i /><i /><i /></div>)}</div>}
      {!borrowings.isPending && !borrowings.error && outstanding.length === 0 && <div className={styles.empty}><span aria-hidden="true">✓</span><h3>Không có bản sao đang mượn</h3><p>Các phiếu mới sẽ xuất hiện tại đây sau khi lập tại quầy.</p></div>}
      {!borrowings.isPending && !borrowings.error && outstanding.length > 0 && visibleItems.length === 0 && <p className={styles.emptyFilter}>Không có bản sao phù hợp với tìm kiếm hoặc bộ lọc.</p>}
      {!borrowings.isPending && !borrowings.error && visibleItems.length > 0 && <div className={styles.loanList}>
        {visibleItems.map(({ borrowing, detail }) => <article className={styles.loanCard} key={detail.id}>
          <div className={styles.loanHeader}><div><p className={styles.loanCode}>PHIẾU · {String(borrowing.id).toUpperCase()}</p><h3>{detail.bookTitle || 'Tên sách chưa có trong dữ liệu'}</h3></div><span className={isOverdue(detail) ? styles.overdueBadge : styles.activeBadge}>{isOverdue(detail) ? 'Quá hạn' : 'Đang mượn'}</span></div>
          <div className={styles.memberName}><span>Độc giả</span><strong>{borrowing.borrowerName || `Mã độc giả ${String(borrowing.userId).slice(0, 8)}`}</strong></div>
          <div className={styles.copyDetails}><span>Mã bản sao <strong>{detail.copyCode || '—'}</strong></span><span>Ngày mượn <strong>{date(borrowing.borrowDate)}</strong></span><span>Hạn trả <strong className={isOverdue(detail) ? styles.overdueDate : ''}>{date(detail.dueDate)}</strong></span><span>Phiếu tổng hợp <strong>{borrowing.status || '—'}</strong></span></div>
          <div className={styles.returnRow}><span>Tình trạng bản này: chưa trả</span><button type="button" className={styles.returnButton} onClick={() => { setMessage(''); setReturnTarget({ borrowing, detail }); }}>Xác nhận trả</button></div>
        </article>)}
      </div>}
    </section>
    {returnTarget && <ReturnCopyDialog item={returnTarget} onClose={() => setReturnTarget(null)} onSuccess={() => { setRecentReturnedBookId(returnTarget.detail.bookId); setReturnTarget(null); setMessage(`Đã ghi nhận trả bản ${returnTarget.detail.copyCode || 'sách'}. Hệ thống đã cập nhật phiếu và xử lý hàng đợi đặt trước.`); }} />}
  </div>;
}
