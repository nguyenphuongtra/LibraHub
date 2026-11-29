import { Link, useSearchParams } from 'react-router-dom';
import styles from './PaymentResultPage.module.css';

export default function PaymentResultPage() {
  const [params] = useSearchParams();
  const state = params.get('success');
  const success = state === 'true';
  const pending = state === 'pending';
  const heading = success ? 'Thanh toán hoàn tất' : pending ? 'Đang xác nhận giao dịch' : 'Chưa hoàn tất thanh toán';
  const description = success
    ? 'VNPay đã xác nhận giao dịch. Khoản phạt của bạn đã được cập nhật trong hệ thống.'
    : pending
      ? 'Giao dịch VNPay đã được gửi. Hệ thống đang cập nhật trạng thái thanh toán; vui lòng chờ xác nhận trước khi thử lại.'
      : 'Giao dịch chưa được xác nhận thành công. Bạn có thể kiểm tra khoản phạt và thử lại khi sẵn sàng.';

  return <main className={styles.page}>
    <div className={styles.glowOne} aria-hidden="true" /><div className={styles.glowTwo} aria-hidden="true" />
    <section className={styles.card} aria-live="polite">
      <div className={`${styles.iconWrap} ${success ? styles.iconSuccess : pending ? styles.iconPending : styles.iconFailure}`}>
        {success ? <svg viewBox="0 0 48 48" aria-hidden="true"><path d="m13 24 7 7 16-17" /></svg> : pending ? <span className={styles.spinner} aria-hidden="true" /> : <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14v12m0 8h.02" /><circle cx="24" cy="24" r="17" /></svg>}
      </div>
      <p className={styles.eyebrow}>{success ? 'GIAO DỊCH THÀNH CÔNG' : pending ? 'ĐANG ĐỐI SOÁT' : 'GIAO DỊCH CHƯA THÀNH CÔNG'}</p>
      <h1>{heading}</h1>
      <p className={styles.description}>{description}</p>
      <div className={`${styles.notice} ${pending ? styles.noticePending : success ? styles.noticeSuccess : styles.noticeFailure}`}>
        <span aria-hidden="true">{success ? '✓' : pending ? '◷' : 'i'}</span>
        <p>{success ? 'Số dư còn phải trả sẽ hiển thị là 0₫ nếu bạn đã thanh toán đủ khoản phạt.' : pending ? 'Không tạo thêm giao dịch cho cùng khoản phạt khi trạng thái này còn đang chờ.' : 'Nếu tài khoản ngân hàng đã trừ tiền, hãy chờ hệ thống cập nhật trước khi thanh toán lại.'}</p>
      </div>
      <div className={styles.actions}>
        <Link className={styles.primaryButton} to="/fines">Xem khoản phạt</Link>
        <Link className={styles.secondaryButton} to="/borrowings">Sách đang mượn</Link>
      </div>
      <div className={styles.security}><span aria-hidden="true">▣</span><span>Thanh toán được xử lý an toàn qua cổng VNPay</span></div>
    </section>
    <Link className={styles.backHome} to="/">← Trở về trang chủ</Link>
  </main>;
}
