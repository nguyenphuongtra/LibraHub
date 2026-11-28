import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import { renewalsApi } from '../api/renewalsApi';
import { useCreateRenewal } from '../hooks/useRenewals';
import styles from '../pages/MyBorrowingsPage.module.css';

const isoDate = (value) => String(value ?? '').slice(0, 10);
const formatDate = (value) => value
  ? new Date(`${isoDate(value)}T12:00:00`).toLocaleDateString('vi-VN')
  : '—';
const nextDate = (value) => {
  const date = new Date(`${isoDate(value)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
const money = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value ?? 0);

export default function RenewalRequestForm({ copy, onClose, onSuccess }) {
  const [requestedDueDate, setRequestedDueDate] = useState('');
  const [reason, setReason] = useState('');
  const mutation = useCreateRenewal();
  const feePreview = useQuery({
    queryKey: ['renewalFeePreview', copy.id],
    queryFn: ({ signal }) => renewalsApi.getFeePreview(copy.id, { signal }),
    enabled: Boolean(copy.id),
  });
  const minimumDate = useMemo(() => nextDate(copy.dueDate), [copy.dueDate]);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !mutation.isPending) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mutation.isPending, onClose]);

  async function submit(event) {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (mutation.isPending || feePreview.isPending || feePreview.error || !requestedDueDate || requestedDueDate < minimumDate || !trimmedReason || trimmedReason.length > 500) return;
    try {
      const result = await mutation.mutateAsync({
        borrowingDetailId: copy.id,
        requestedDueDate,
        reason: trimmedReason,
      });
      onSuccess(result);
    } catch {
      // The API error is rendered below with the backend's response message.
    }
  }

  return <div className={styles.modalBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !mutation.isPending) onClose(); }}>
    <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="renewal-form-title" aria-describedby="renewal-form-description">
      <button className={styles.modalClose} type="button" onClick={onClose} disabled={mutation.isPending} aria-label="Đóng biểu mẫu">×</button>
      <p className={styles.eyebrow}>YÊU CẦU GIA HẠN</p>
      <h2 id="renewal-form-title">Xin gia hạn sách</h2>
      <div id="renewal-form-description" className={styles.modalBookInfo}>
        <strong>{copy.bookTitle || `Sách · ${String(copy.bookId).slice(0, 8)}`}</strong>
        <span>Mã bản sao: {copy.copyCode || '—'}</span>
        <span>Hạn trả hiện tại: {formatDate(copy.dueDate)}</span>
      </div>
      <div className={styles.modalBookInfo} aria-live="polite">
        <strong>Phí gia hạn</strong>
        {feePreview.isPending ? <span>Đang tính theo chính sách…</span> : feePreview.error ? <ApiError error={feePreview.error} onRetry={() => feePreview.refetch()} /> : <span>{money(feePreview.data.amount)} · Chỉ ghi nhận khi thủ thư duyệt yêu cầu.</span>}
      </div>
      <form className={styles.renewalForm} onSubmit={submit}>
        <label className={styles.formField} htmlFor="renewal-requested-date">Hạn trả mong muốn
          <input id="renewal-requested-date" type="date" min={minimumDate} value={requestedDueDate} onChange={(event) => setRequestedDueDate(event.target.value)} required disabled={mutation.isPending} />
        </label>
        <label className={styles.formField} htmlFor="renewal-reason">Lý do gia hạn
          <textarea id="renewal-reason" rows={4} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} required disabled={mutation.isPending} placeholder="Chia sẻ lý do bạn cần thêm thời gian…" />
          <span className={styles.characterCount}>{reason.length}/500 ký tự</span>
        </label>
        {mutation.error && <ApiError error={mutation.error} />}
        <p className={styles.backendDecision}>Yêu cầu sẽ được thủ thư xem xét. Hạn trả chỉ thay đổi sau khi được duyệt.</p>
        <div className={styles.modalActions}>
          <button type="button" className={styles.cancelButton} onClick={onClose} disabled={mutation.isPending}>Hủy</button>
          <button type="submit" className={styles.submitButton} disabled={mutation.isPending || feePreview.isPending || feePreview.error || !requestedDueDate || requestedDueDate < minimumDate || !reason.trim()}>{mutation.isPending ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
        </div>
      </form>
    </section>
  </div>;
}
