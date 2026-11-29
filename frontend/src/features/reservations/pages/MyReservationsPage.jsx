import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../../../components/common/PageContainer';
import ApiError from '../../../components/feedback/ApiError';
import { useAuth } from '../../../hooks/useAuth';
import { useCancelReservation, useMyReservations } from '../hooks/useReservations';
import ReservationStatus from '../components/ReservationStatus';
import styles from './MyReservationsPage.module.css';

const ACTIVE_STATUSES = new Set(['Waiting', 'ReadyForPickup']);
const HISTORY_STATUSES = new Set(['Fulfilled', 'Cancelled', 'Expired']);
const date = (value) => value ? new Date(value).toLocaleDateString('vi-VN') : '—';
const tabs = [
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'history', label: 'Lịch sử' },
];

export default function MyReservationsPage() {
  const { user, isAuthenticated } = useAuth();
  const reservations = useMyReservations();
  const cancelReservation = useCancelReservation();
  const [tab, setTab] = useState('active');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [message, setMessage] = useState('');
  const allItems = useMemo(() => (reservations.data ?? []).slice().sort((left, right) => new Date(right.reservationDate) - new Date(left.reservationDate)), [reservations.data]);
  const activeItems = allItems.filter((item) => ACTIVE_STATUSES.has(item.status));
  const historyItems = allItems.filter((item) => HISTORY_STATUSES.has(item.status));
  const items = tab === 'active' ? activeItems : historyItems;

  async function confirmCancel() {
    if (!cancelTarget || cancelReservation.isPending) return;
    try {
      const result = await cancelReservation.mutateAsync(cancelTarget.id);
      setCancelTarget(null);
      setMessage(result.message || 'Yêu cầu hủy đặt trước đã được xử lý.');
    } catch {
      // Keep confirmation open and show the backend response, including any conflict.
    }
  }

  if (!isAuthenticated || user?.role !== 'Member') {
    return <PageContainer className={styles.page}>
      <header className={styles.pageHead}><div><p className={styles.eyebrow}>LIBRAHUB · HÀNG ĐẶT TRƯỚC</p><h1>Sách bạn đã đặt</h1><p>Theo dõi các lượt đặt trước và trạng thái nhận sách.</p></div></header>
      <div className={styles.accessCard}><p>{isAuthenticated ? 'Thông tin đặt trước cá nhân chỉ dành cho tài khoản thành viên.' : 'Đăng nhập bằng tài khoản thành viên để xem và quản lý lượt đặt trước.'}</p>{!isAuthenticated && <Link to="/login" state={{ from: '/reservations' }} className={styles.primaryLink}>Đăng nhập</Link>}</div>
    </PageContainer>;
  }

  return <PageContainer className={styles.page}>
    <header className={styles.pageHead}>
      <div><p className={styles.eyebrow}>LIBRAHUB · HÀNG ĐẶT TRƯỚC</p><h1>Sách bạn đã đặt</h1><p>Theo dõi vị trí hàng đợi và thời hạn nhận sách do thư viện phân bổ.</p></div>
      <Link className={styles.primaryLink} to="/books">Tìm thêm sách <span aria-hidden="true">↗</span></Link>
    </header>

    <section className={styles.stats} aria-label="Thống kê đặt trước" aria-busy={reservations.isPending}>
      <div><span>Đang hoạt động</span><strong>{reservations.isPending ? '—' : activeItems.length}</strong></div>
      <div><span>Chờ đến lượt</span><strong>{reservations.isPending ? '—' : activeItems.filter((item) => item.status === 'Waiting').length}</strong></div>
      <div><span>Sẵn sàng nhận</span><strong>{reservations.isPending ? '—' : activeItems.filter((item) => item.status === 'ReadyForPickup').length}</strong></div>
      <div><span>Lịch sử</span><strong>{reservations.isPending ? '—' : historyItems.length}</strong></div>
    </section>

    {message && <div className={styles.successMessage} role="status">{message}<button type="button" onClick={() => setMessage('')} aria-label="Đóng thông báo">×</button></div>}
    <section className={styles.panel} aria-labelledby="reservation-list-heading">
      <div className={styles.panelHeading}><div><p className={styles.eyebrow}>DANH SÁCH CỦA BẠN</p><h2 id="reservation-list-heading">Lượt đặt trước</h2></div><span className={styles.count}>{reservations.isPending ? 'Đang tải…' : `${items.length} lượt`}</span></div>
      <div className={styles.tabs} role="tablist" aria-label="Lọc lượt đặt trước">
        {tabs.map((item) => <button key={item.id} type="button" role="tab" id={`reservation-tab-${item.id}`} aria-selected={tab === item.id} aria-controls="reservation-list" className={tab === item.id ? styles.tabActive : styles.tab} onClick={() => setTab(item.id)}>{item.label}</button>)}
      </div>

      {reservations.error && <ApiError error={reservations.error} onRetry={() => reservations.refetch()} />}
      {reservations.isPending && <div className={styles.skeletonList} role="status" aria-label="Đang tải lượt đặt trước">{[0, 1, 2].map((item) => <div className={styles.skeletonCard} key={item}><span /><div><i /><i /><i /></div></div>)}</div>}
      {!reservations.isPending && !reservations.error && items.length === 0 && <div className={styles.empty} role="status"><span aria-hidden="true">◷</span><h3>{tab === 'active' ? 'Bạn chưa có lượt đặt đang hoạt động' : 'Chưa có lịch sử đặt trước'}</h3><p>{tab === 'active' ? 'Khi sách không còn bản sẵn sàng, bạn có thể đặt trước từ trang chi tiết sách.' : 'Các lượt hoàn tất, hủy hoặc hết hạn sẽ được lưu tại đây.'}</p>{tab === 'active' && <Link to="/books">Khám phá danh mục sách →</Link>}</div>}

      {!reservations.isPending && !reservations.error && items.length > 0 && <div id="reservation-list" role="tabpanel" aria-labelledby={`reservation-tab-${tab}`} className={styles.reservationList}>
        {items.map((reservation) => {
          const canCancel = reservation.status === 'Waiting' || reservation.status === 'ReadyForPickup';
          return <article className={styles.reservationCard} key={reservation.id}>
            <Link to={`/books/${reservation.bookId}`} className={styles.coverLink} aria-label={`Xem ${reservation.bookTitle || 'chi tiết sách'}`}>
              {reservation.coverImageUrl ? <img className={styles.cover} src={reservation.coverImageUrl} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} /> : <span className={styles.coverFallback} aria-hidden="true">LH</span>}
            </Link>
            <div className={styles.reservationInfo}>
              <div className={styles.titleRow}><h3><Link to={`/books/${reservation.bookId}`}>{reservation.bookTitle || 'Tên sách chưa có trong dữ liệu'}</Link></h3><ReservationStatus reservation={reservation} /></div>
              <p className={styles.reservationDate}>Đặt ngày {date(reservation.reservationDate)}</p>
              {reservation.status === 'Waiting' && reservation.queuePosition == null && <p className={styles.queueNote}>Đang chờ hệ thống phân bổ lượt theo hàng đợi.</p>}
            </div>
            {canCancel && <button type="button" className={styles.cancelButton} disabled={cancelReservation.isPending} onClick={() => { setMessage(''); setCancelTarget(reservation); }}>Hủy đặt trước</button>}
          </article>;
        })}
      </div>}
    </section>

    {cancelTarget && <div className={styles.dialogBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !cancelReservation.isPending) setCancelTarget(null); }}>
      <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="cancel-reservation-heading" aria-describedby="cancel-reservation-description">
        <p className={styles.eyebrow}>XÁC NHẬN HỦY</p><h2 id="cancel-reservation-heading">Hủy lượt đặt trước?</h2>
        <p id="cancel-reservation-description">Bạn sắp hủy “{cancelTarget.bookTitle || 'sách đã đặt'}”. Nếu đang được giữ bản sao, hệ thống sẽ giải phóng bản đó và xử lý hàng đợi tiếp theo.</p>
        {cancelReservation.error && <ApiError error={cancelReservation.error} />}
        <div className={styles.dialogActions}><button type="button" className={styles.keepButton} disabled={cancelReservation.isPending} onClick={() => setCancelTarget(null)}>Giữ lượt đặt</button><button type="button" className={styles.confirmCancelButton} disabled={cancelReservation.isPending} onClick={confirmCancel}>{cancelReservation.isPending ? 'Đang hủy…' : 'Xác nhận hủy'}</button></div>
      </section>
    </div>}
  </PageContainer>;
}
