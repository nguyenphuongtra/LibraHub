import { useEffect } from 'react';
import styles from './Toast.module.css';

// Thông báo nổi góc phải màn hình, tự ẩn sau vài giây.
// toast = { id, type: 'success' | 'error', message } hoặc null.
export default function Toast({ toast, onClose, duration = 4000 }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timer);
  }, [toast, onClose, duration]);

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={`${styles.toast} ${toast.type === 'error' ? styles.error : styles.success}`}>
          <span className={styles.icon} aria-hidden="true">{toast.type === 'error' ? '!' : '✓'}</span>
          <p className={styles.message}>{toast.message}</p>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Đóng thông báo">×</button>
        </div>
      )}
    </div>
  );
}
