import { useEffect, useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import { useReturnBorrowingCopy } from '../hooks/useStaffCirculation';
import styles from './ReturnCopyDialog.module.css';

const CONDITIONS = [
  ['New', 'Mới'],
  ['Good', 'Tốt'],
  ['Worn', 'Sờn / cũ'],
  ['Damaged', 'Hư hỏng'],
  ['Lost', 'Thất lạc'],
];

export default function ReturnCopyDialog({ item, onClose, onSuccess }) {
  const [condition, setCondition] = useState('Good');
  const [note, setNote] = useState('');
  const returnCopy = useReturnBorrowingCopy();

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !returnCopy.isPending) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [returnCopy.isPending, onClose]);

  async function submit(event) {
    event.preventDefault();
    if (returnCopy.isPending || item.detail.returnDate) return;
    try {
      const borrowing = await returnCopy.mutateAsync({
        borrowingId: item.borrowing.id,
        bookCopyId: item.detail.bookCopyId,
        payload: { condition, note: note.trim() || null },
      });
      onSuccess(borrowing);
    } catch {
      // Keep the dialog open with the backend error visible for retry or correction.
    }
  }

  return <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !returnCopy.isPending) onClose(); }}>
    <section className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="return-copy-heading">
      <button className={styles.close} type="button" onClick={onClose} disabled={returnCopy.isPending} aria-label="Đóng hộp thoại">×</button>
      <p className={styles.eyebrow}>XÁC NHẬN TRẢ BẢN SAO</p>
      <h2 id="return-copy-heading">Ghi nhận sách được trả?</h2>
      <div className={styles.copySummary}><strong>{item.detail.bookTitle || 'Sách'}</strong><span>{item.detail.copyCode || 'Bản sao chưa có mã'}</span><small>Phiếu {String(item.borrowing.id).slice(0, 8).toUpperCase()}</small></div>
      <form onSubmit={submit}>
        <label className={styles.field} htmlFor="returned-copy-condition">Tình trạng khi trả
          <select id="returned-copy-condition" value={condition} onChange={(event) => setCondition(event.target.value)} disabled={returnCopy.isPending}>
            {CONDITIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className={styles.field} htmlFor="returned-copy-note">Ghi chú <span>Không bắt buộc</span>
          <textarea id="returned-copy-note" rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} disabled={returnCopy.isPending} placeholder="Ghi chú tình trạng khi nhận…" />
        </label>
        {returnCopy.error && <ApiError error={returnCopy.error} />}
        <p className={styles.backendNote}>Hệ thống sẽ cập nhật trạng thái phiếu, bản sao, khoản phạt và hàng đợi đặt trước.</p>
        <div className={styles.actions}><button type="button" className={styles.cancel} onClick={onClose} disabled={returnCopy.isPending}>Quay lại</button><button type="submit" className={styles.confirm} disabled={returnCopy.isPending || item.detail.returnDate}>{returnCopy.isPending ? 'Đang ghi nhận…' : 'Xác nhận trả'}</button></div>
      </form>
    </section>
  </div>;
}
