import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import PageContainer from '../../../components/common/PageContainer';
import Pagination from '../../../components/common/Pagination';
import { useAuth } from '../../../hooks/useAuth';
import { borrowingsApi } from '../api/borrowingsApi';
import { useRenewals } from '../hooks/useRenewals';
import RenewalRequestForm from '../components/RenewalRequestForm';
import styles from './MyBorrowingsPage.module.css';

const PAGE_SIZE = 20;
const API_PAGE_SIZE = 50;
const EMPTY_RENEWALS = [];
const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'borrowed', label: 'Đang mượn' },
  { id: 'dueSoon', label: 'Sắp đến hạn' },
  { id: 'overdue', label: 'Quá hạn' },
  { id: 'returned', label: 'Đã trả' },
];
const RENEWAL_STATUS = { Pending: 'Đang chờ duyệt', Approved: 'Đã duyệt', Rejected: 'Bị từ chối' };
const dateOnly = (value) => String(value ?? '').slice(0, 10);
const todayIso = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};
const formatDate = (value) => value
  ? new Date(`${dateOnly(value)}T12:00:00`).toLocaleDateString('vi-VN')
  : '—';
const asArray = (value) => Array.isArray(value) ? value : value?.items ?? [];

async function fetchAllMyBorrowings(signal) {
  const first = await borrowingsApi.getMine({ page: 1, pageSize: API_PAGE_SIZE }, { signal });
  const pages = [first];
  for (let currentPage = 2; currentPage <= (first.totalPages ?? 1); currentPage += 1) {
    pages.push(await borrowingsApi.getMine({ page: currentPage, pageSize: API_PAGE_SIZE }, { signal }));
  }
  return { ...first, items: pages.flatMap((result) => result.items ?? []) };
}

export default function BorrowingsPage() {
  const { user, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [renewalTarget, setRenewalTarget] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const isMember = user?.role === 'Member';

  const borrowings = useQuery({
    queryKey: ['borrowings', 'mine', 'all-pages'],
    queryFn: ({ signal }) => fetchAllMyBorrowings(signal),
    enabled: isAuthenticated && isMember,
  });
  const renewals = useRenewals();
  const copies = useMemo(() => asArray(borrowings.data).flatMap((borrowing) =>
    (borrowing.details ?? []).map((detail) => ({ borrowing, detail }))), [borrowings.data]);
  const copyByDetailId = useMemo(() => new Map(copies.map(({ detail }) => [detail.id, detail])), [copies]);
  const renewalItems = renewals.data ?? EMPTY_RENEWALS;
  const pendingRenewalDetails = useMemo(() => new Set(renewalItems.filter((request) => request.status === 'Pending').map((request) => request.borrowingDetailId)), [renewalItems]);
  const today = todayIso();
  const stats = useMemo(() => copies.reduce((result, item) => {
    const { detail } = item;
    if (detail.returnDate) {
      result.returned += 1;
      return result;
    }
    result.borrowed += 1;
    if (dateOnly(detail.dueDate) < today) result.overdue += 1;
    else {
      const due = new Date(`${dateOnly(detail.dueDate)}T12:00:00`);
      const daysLeft = Math.ceil((due.getTime() - new Date(`${today}T12:00:00`).getTime()) / 86_400_000);
      if (daysLeft >= 0 && daysLeft <= 7) result.dueSoon += 1;
    }
    return result;
  }, { borrowed: 0, dueSoon: 0, overdue: 0, returned: 0 }), [copies, today]);
  const filteredCopies = useMemo(() => copies.filter(({ detail }) => {
    const returned = Boolean(detail.returnDate);
    const overdue = !returned && dateOnly(detail.dueDate) < today;
    const dueSoon = !returned && !overdue && (() => {
      const due = new Date(`${dateOnly(detail.dueDate)}T12:00:00`);
      const daysLeft = Math.ceil((due.getTime() - new Date(`${today}T12:00:00`).getTime()) / 86_400_000);
      return daysLeft >= 0 && daysLeft <= 7;
    })();
    if (filter === 'returned') return returned;
    if (filter === 'overdue') return overdue;
    if (filter === 'dueSoon') return dueSoon;
    if (filter === 'borrowed') return !returned && !overdue;
    return true;
  }), [copies, filter, today]);

  if (!isAuthenticated) {
    return <PageContainer className={styles.page}>
      <header className={styles.pageHead}><div><p className={styles.eyebrow}>LIBRAHUB · TÀI KHOẢN CỦA BẠN</p><h1>Sách đang mượn</h1><p>Đăng nhập để theo dõi các bản sao và lịch sử mượn của bạn.</p></div></header>
      <div className={styles.accessCard}><p>Thông tin phiếu mượn chỉ hiển thị sau khi bạn đăng nhập.</p><Link to="/login" state={{ from: '/borrowings' }} className={styles.loginButton}>Đăng nhập</Link></div>
    </PageContainer>;
  }

  if (!isMember) {
    return <PageContainer className={styles.page}>
      <header className={styles.pageHead}><div><p className={styles.eyebrow}>LIBRAHUB · LƯU THÔNG</p><h1>Sách đang mượn</h1><p>Trang này dành cho thành viên theo dõi phiếu mượn cá nhân.</p></div></header>
      <div className={styles.accessCard}><p>Đăng nhập bằng tài khoản thành viên để xem sách đang mượn.</p><Link to="/" className={styles.loginButton}>Về trang chủ</Link></div>
    </PageContainer>;
  }

  const dataError = borrowings.error;
  const loading = borrowings.isPending;
  const total = copies.length;
  const pageCount = Math.ceil(filteredCopies.length / PAGE_SIZE);
  const pageCopies = filteredCopies.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return <PageContainer className={styles.page}>
    <header className={styles.pageHead}>
      <div><p className={styles.eyebrow}>LIBRAHUB · TÀI KHOẢN CỦA BẠN</p><h1>Sách đang mượn</h1><p>Theo dõi từng bản sao, hạn trả và lịch sử mượn tại thư viện.</p></div>
      <Link to="/books" className={styles.exploreLink}>Khám phá sách <span aria-hidden="true">↗</span></Link>
    </header>

    <section className={styles.stats} aria-label="Thống kê sách mượn" aria-busy={loading}>
      {[
        ['Đang mượn', stats.borrowed, 'statGreen'],
        ['Sắp đến hạn', stats.dueSoon, 'statAmber'],
        ['Quá hạn', stats.overdue, 'statRed'],
        ['Đã trả', stats.returned, 'statMuted'],
      ].map(([label, value, tone]) => <div className={styles.statCard} key={label}>
        <span>{label}</span><strong className={styles[tone]}>{loading ? '—' : value}</strong><small>bản sao</small>
      </div>)}
    </section>

    <section className={styles.listPanel} aria-labelledby="history-heading">
      <div className={styles.listHeader}>
        <div><p className={styles.eyebrow}>THEO DÕI CỦA BẠN</p><h2 id="history-heading">Lịch sử mượn</h2></div>
        <span className={styles.totalCount}>{loading ? 'Đang tải…' : `${total} bản sao`}</span>
      </div>
      <div className={styles.filters} role="group" aria-label="Lọc sách mượn">
        {FILTERS.map((item) => <button key={item.id} type="button" className={filter === item.id ? styles.filterActive : styles.filterButton} aria-pressed={filter === item.id} onClick={() => { setFilter(item.id); setPage(1); }}>{item.label}</button>)}
      </div>

      {dataError && <ApiError error={dataError} onRetry={() => borrowings.refetch()} />}
      {successMessage && <div className={styles.successMessage} role="status">{successMessage}<button type="button" onClick={() => setSuccessMessage('')} aria-label="Đóng thông báo">×</button></div>}
      {loading && <div className={styles.skeletonList} role="status" aria-label="Đang tải phiếu mượn">
        {[0, 1, 2].map((item) => <div className={styles.skeletonRow} key={item}><span className={styles.skeletonCover} /><span className={styles.skeletonContent}><i /><i /><i /></span></div>)}
      </div>}
      {!loading && !dataError && total === 0 && <div className={styles.emptyState}>
        <span className={styles.emptyIcon} aria-hidden="true">▤</span><h3>Bạn chưa có phiếu mượn</h3><p>Sách mượn tại quầy sẽ xuất hiện ở đây.</p><Link to="/books">Tìm sách trong thư viện <span aria-hidden="true">→</span></Link>
      </div>}
      {!loading && !dataError && total > 0 && filteredCopies.length === 0 && <div className={styles.filteredEmpty} role="status">Không có bản sao nào trong mục “{FILTERS.find((item) => item.id === filter)?.label}”.</div>}

      {!loading && !dataError && pageCopies.length > 0 && <div className={styles.copyList}>
        {pageCopies.map(({ borrowing, detail }) => {
          const bookTitle = detail.bookTitle || `Sách · ${String(detail.bookId).slice(0, 8)}`;
          const returned = Boolean(detail.returnDate);
          const overdue = !returned && dateOnly(detail.dueDate) < today;
          const dueSoon = !returned && !overdue && (() => {
            const daysLeft = Math.ceil((new Date(`${dateOnly(detail.dueDate)}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86_400_000);
            return daysLeft >= 0 && daysLeft <= 7;
          })();
          const status = returned ? 'Đã trả' : overdue ? 'Quá hạn' : dueSoon ? 'Sắp đến hạn' : 'Đang mượn';
          const statusClass = returned ? styles.badgeReturned : overdue ? styles.badgeOverdue : dueSoon ? styles.badgeDueSoon : styles.badgeBorrowed;
          const canRequestRenewal = !returned && !overdue && !pendingRenewalDetails.has(detail.id) && !renewals.isPending && !renewals.error;
          return <article className={styles.copyRow} key={detail.id}>
            <Link to={`/books/${detail.bookId}`} className={styles.coverLink} aria-label={`Xem sách ${bookTitle}`}>
              {detail.coverImageUrl ? <img className={styles.cover} src={detail.coverImageUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} /> : <span className={styles.coverFallback} aria-hidden="true">LH</span>}
            </Link>
            <div className={styles.copyInfo}>
              <div className={styles.titleLine}><h3><Link to={`/books/${detail.bookId}`}>{bookTitle}</Link></h3><span className={`${styles.badge} ${statusClass}`}>{status}</span></div>
              <p className={styles.copyCode}>Mã bản sao <strong>{detail.copyCode || '—'}</strong></p>
              <dl className={styles.loanFacts}>
                <div><dt>Ngày mượn</dt><dd>{formatDate(borrowing.borrowDate)}</dd></div>
                <div><dt>Hạn trả</dt><dd className={overdue ? styles.overdueDate : ''}>{formatDate(detail.dueDate)}</dd></div>
                <div><dt>Ngày trả</dt><dd>{formatDate(detail.returnDate)}</dd></div>
                <div><dt>Gia hạn</dt><dd>{detail.renewalCount ?? 0} lần</dd></div>
              </dl>
              <small className={styles.borrowingId}>Phiếu {String(borrowing.id).slice(0, 8).toUpperCase()}</small>
              {!returned && <div className={styles.renewalAction}>
                {pendingRenewalDetails.has(detail.id)
                  ? <span className={styles.pendingHint}>Đang có yêu cầu gia hạn chờ duyệt</span>
                  : renewals.isPending
                    ? <span className={styles.pendingHint}>Đang kiểm tra yêu cầu gia hạn…</span>
                    : renewals.error
                      ? <span className={styles.pendingHint}>Không thể xác minh yêu cầu gia hạn hiện tại.</span>
                      : canRequestRenewal && <button type="button" className={styles.renewalButton} onClick={() => { setSuccessMessage(''); setRenewalTarget(detail); }}>Yêu cầu gia hạn</button>}
              </div>}
            </div>
          </article>;
        })}
      </div>}

      {!loading && !dataError && <Pagination page={page} pageCount={pageCount} from={filteredCopies.length ? (page - 1) * PAGE_SIZE + 1 : 0} to={Math.min(page * PAGE_SIZE, filteredCopies.length)} total={filteredCopies.length} pageSize={PAGE_SIZE} itemLabel="bản sao" onPageChange={setPage} />}
    </section>

    <section className={styles.listPanel} aria-labelledby="renewal-history-heading">
      <div className={styles.listHeader}>
        <div><p className={styles.eyebrow}>THEO DÕI KẾT QUẢ</p><h2 id="renewal-history-heading">Lịch sử yêu cầu gia hạn</h2></div>
        <span className={styles.totalCount}>{renewals.isPending ? 'Đang tải…' : `${renewalItems.length} yêu cầu`}</span>
      </div>
      {renewals.isPending && <div className={styles.historyLoading} role="status" aria-busy="true">Đang tải lịch sử yêu cầu gia hạn…</div>}
      {renewals.error && <ApiError error={renewals.error} onRetry={() => renewals.refetch()} />}
      {!renewals.isPending && !renewals.error && renewalItems.length === 0 && <div className={styles.filteredEmpty}>Bạn chưa gửi yêu cầu gia hạn nào.</div>}
      {!renewals.isPending && !renewals.error && renewalItems.length > 0 && <div className={styles.renewalHistory}>
        {renewalItems.map((request) => {
          const detail = copyByDetailId.get(request.borrowingDetailId);
          const requestTitle = detail?.bookTitle || `Sách · ${String(detail?.bookId ?? request.borrowingDetailId).slice(0, 8)}`;
          const statusStyle = request.status === 'Approved' ? styles.historyApproved : request.status === 'Rejected' ? styles.historyRejected : styles.historyPending;
          return <article className={styles.historyItem} key={request.id}>
            <div className={styles.historyTop}><div><h3>{requestTitle}</h3><span>{detail?.copyCode ? `Bản sao ${detail.copyCode}` : 'Yêu cầu gia hạn bản sao'}</span></div><span className={`${styles.historyStatus} ${statusStyle}`}>{RENEWAL_STATUS[request.status] || request.status}</span></div>
            <dl className={styles.historyFacts}>
              <div><dt>Ngày gửi</dt><dd>{formatDate(request.requestedAt)}</dd></div>
              <div><dt>Hạn trả cũ</dt><dd>{formatDate(request.originalDueDate)}</dd></div>
              <div><dt>Hạn mong muốn</dt><dd>{formatDate(request.requestedDueDate)}</dd></div>
              <div><dt>Phí gia hạn</dt><dd>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(request.renewalFeeAmount ?? 0)}</dd></div>
            </dl>
            <p className={styles.historyReason}><strong>Lý do:</strong> {request.reason}</p>
            {request.status === 'Rejected' && request.rejectionReason && <p className={styles.rejectionReason}><strong>Lý do từ chối:</strong> {request.rejectionReason}</p>}
          </article>;
        })}
      </div>}
    </section>
    {renewalTarget && <RenewalRequestForm copy={renewalTarget} onClose={() => setRenewalTarget(null)} onSuccess={() => { setRenewalTarget(null); setSuccessMessage('Yêu cầu gia hạn đã được gửi. Hạn trả hiện tại chưa thay đổi.'); }} />}
  </PageContainer>;
}
