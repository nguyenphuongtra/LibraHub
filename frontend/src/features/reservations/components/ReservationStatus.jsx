import styles from './ReservationStatus.module.css';

const LABELS = {
  Waiting: 'Đang chờ',
  ReadyForPickup: 'Sẵn sàng nhận',
  Fulfilled: 'Đã nhận sách',
  Cancelled: 'Đã hủy',
  Expired: 'Hết hạn nhận',
};

export default function ReservationStatus({ reservation }) {
  const { status } = reservation;
  const statusClass = status === 'ReadyForPickup' || status === 'Fulfilled'
    ? styles.ready
    : status === 'Waiting'
      ? styles.waiting
      : styles.inactive;

  return <div className={styles.statusBlock}>
    <span className={`${styles.badge} ${statusClass}`}>{LABELS[status] || status}</span>
    {status === 'Waiting' && reservation.queuePosition != null && <p className={styles.queuePosition}>Vị trí hàng đợi <strong>{reservation.queuePosition}</strong></p>}
    {status === 'ReadyForPickup' && <div className={styles.pickupDetails}>
      <strong>Sách đã sẵn sàng tại quầy thư viện</strong>
      {reservation.copyCode && <span>Mã bản sao: {reservation.copyCode}</span>}
      {!reservation.copyCode && reservation.bookCopyId && <span>Mã bản sao: {reservation.bookCopyId}</span>}
      {reservation.pickupExpiresAt && <span>Vui lòng nhận trước {new Date(reservation.pickupExpiresAt).toLocaleString('vi-VN')}</span>}
      <span>Mang thẻ thành viên đến quầy để nhận sách.</span>
    </div>}
    {status === 'Fulfilled' && <p className={styles.historyNote}>Đặt trước đã hoàn tất khi bản sao được mượn tại quầy.</p>}
    {status === 'Cancelled' && <p className={styles.historyNote}>Lượt đặt trước đã được hủy.</p>}
    {status === 'Expired' && <p className={styles.historyNote}>Thời hạn nhận sách đã kết thúc.</p>}
  </div>;
}
