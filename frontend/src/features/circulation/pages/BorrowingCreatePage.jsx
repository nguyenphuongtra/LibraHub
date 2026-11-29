import { useState } from 'react';
import BorrowingCreateForm from '../components/BorrowingCreateForm';
import styles from './StaffCirculationPage.module.css';

export default function BorrowingCreatePage() {
  const [message, setMessage] = useState('');

  return <div className={styles.page}>
    <header className={styles.pageHead}>
      <div><p className={styles.eyebrow}>NGHIỆP VỤ THƯ VIỆN · LƯU THÔNG</p><h1>Lập phiếu mượn</h1><p>Tra cứu độc giả, chọn các bản sao và xác nhận mượn theo chính sách.</p></div>
    </header>
    {message && <div className={styles.success} role="status">{message}<button type="button" onClick={() => setMessage('')} aria-label="Đóng thông báo">×</button></div>}
    <BorrowingCreateForm onCreated={(borrowing) => setMessage(`Đã tạo phiếu ${String(borrowing.id).slice(0, 8).toUpperCase()}. Hạn trả do hệ thống tính theo policy.`)} />
  </div>;
}