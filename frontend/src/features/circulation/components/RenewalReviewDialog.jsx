import { useEffect, useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useReviewRenewal } from '../hooks/useRenewals';
import styles from './RenewalReviewDialog.module.css';

const formatDate = (value) => value
  ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN')
  : '—';
const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value ?? 0);

export default function RenewalReviewDialog({ request, decision, onClose, onSuccess }) {
  const [rejectionReason, setRejectionReason] = useState('');
  const review = useReviewRenewal();
  const rejecting = decision === 'Rejected';

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !review.isPending) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [review.isPending, onClose]);

  async function submit(event) {
    event.preventDefault();
    const reason = rejectionReason.trim();
    if (review.isPending || (rejecting && (!reason || reason.length > 500))) return;
    const payload = rejecting ? { status: 'Rejected', rejectionReason: reason } : { status: 'Approved' };
    try {
      const result = await review.mutateAsync({ id: request.id, payload });
      onSuccess(result);
    } catch {
      // Keep the dialog open so the backend error, including a 409 conflict, remains visible.
    }
  }

  return <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !review.isPending) onClose(); }}>
    <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="review-dialog-title" aria-describedby="review-dialog-description">
      <button className={styles.close} type="button" onClick={onClose} disabled={review.isPending} aria-label="Đóng hộp thoại">×</button>
      <p className={styles.eyebrow}>{rejecting ? 'TỪ CHỐI YÊU CẦU' : 'XÁC NHẬN DUYỆT'}</p>
      <h2 id="review-dialog-title">{rejecting ? 'Từ chối gia hạn' : 'Duyệt yêu cầu gia hạn?'}</h2>
      <p id="review-dialog-description" className={styles.description}>{request.borrowerName || 'Độc giả'} · {request.bookTitle || 'Sách'} · {request.copyCode || 'Bản sao'}</p>
      <div className={styles.requestSummary}>
        <span>Hạn trả ban đầu <strong>{formatDate(request.originalDueDate)}</strong></span>
        <span>Hạn mong muốn <strong>{formatDate(request.requestedDueDate)}</strong></span>
        <span>Phí gia hạn <strong>{money(request.renewalFeeAmount)}</strong></span>
        <p><strong>Lý do của độc giả:</strong> {request.reason}</p>
      </div>
      <form onSubmit={submit}>
        {rejecting && <label className={styles.reasonField} htmlFor="review-rejection-reason">Lý do từ chối
          <textarea id="review-rejection-reason" rows={4} maxLength={500} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} required disabled={review.isPending} placeholder="Nhập lý do để thông báo cho độc giả…" />
          <span>{rejectionReason.length}/500 ký tự</span>
        </label>}
        {!rejecting && <p className={styles.approvalNote}>Phí trên sẽ được ghi nhận cùng lúc với việc duyệt yêu cầu. Hạn trả mới chỉ được cập nhật bởi hệ thống sau khi yêu cầu được duyệt.</p>}
        {review.error && <ApiError error={review.error} />}
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onClose} disabled={review.isPending}>Hủy</button>
          <button type="submit" className={rejecting ? styles.reject : styles.approve} disabled={review.isPending || (rejecting && !rejectionReason.trim())}>{review.isPending ? 'Đang xử lý…' : rejecting ? 'Xác nhận từ chối' : 'Xác nhận duyệt'}</button>
        </div>
      </form>
    </section>
  </div>;
}
