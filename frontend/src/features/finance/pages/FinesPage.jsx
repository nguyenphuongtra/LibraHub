import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import { useAuth } from '../../../hooks/useAuth';
import { finesApi } from '../api/finesApi';
import { paymentsApi } from '../api/paymentsApi';
import styles from './FinesPage.module.css';

const money = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount ?? 0);
const date = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : '—';
const fineName = { Overdue: 'Trả sách quá hạn', Damaged: 'Sách hư hỏng', Lost: 'Sách thất lạc' };
const asItems = (data) => Array.isArray(data) ? data : data?.items ?? [];

async function getAllFines(signal) {
  const first = await finesApi.getAll({ page: 1, pageSize: 100 }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) pages.push(await finesApi.getAll({ page, pageSize: 100 }, { signal }));
  return pages.flatMap((result) => result.items ?? []);
}

export default function FinesPage() {
  const { user, isAuthenticated } = useAuth();
  const [paymentError, setPaymentError] = useState(null);
  const isMember = user?.role === 'Member';
  const fines = useQuery({ queryKey: ['fines', 'mine'], queryFn: ({ signal }) => getAllFines(signal), enabled: isAuthenticated && isMember });
  const overdue = useQuery({ queryKey: ['fines', 'my-overdue'], queryFn: ({ signal }) => finesApi.getMyOverdue({ signal }), enabled: isAuthenticated && isMember });
  const pay = useMutation({
    mutationFn: (fine) => paymentsApi.createVnPay({ fineId: fine.id, amount: Number(fine.outstandingAmount) }),
    onSuccess: ({ paymentUrl }) => window.location.assign(paymentUrl),
    onError: (error) => setPaymentError(error),
  });
  const items = asItems(fines.data);
  const overdueItems = asItems(overdue.data);
  const outstandingTotal = useMemo(() => items.reduce((sum, item) => sum + Number(item.outstandingAmount || 0), 0), [items]);
  const estimateTotal = useMemo(() => overdueItems.reduce((sum, item) => sum + Number(item.estimatedAmount || 0), 0), [overdueItems]);

  if (!isAuthenticated || !isMember) return <main className={styles.page}>
    <section className={styles.accessCard}><span className={styles.accessIcon}>₫</span><p className={styles.eyebrow}>TÀI KHOẢN BẠN ĐỌC</p><h1>Tiền phạt của tôi</h1><p>Đăng nhập bằng tài khoản bạn đọc để xem số ngày quá hạn, khoản phạt và trạng thái thanh toán.</p><Link className={styles.primaryLink} to={isAuthenticated ? '/' : '/login'}>{isAuthenticated ? 'Về trang chủ' : 'Đăng nhập'}</Link></section>
  </main>;

  return <main className={styles.page}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>LIBRAHUB · TÀI KHOẢN CỦA BẠN</p><h1>Tiền phạt</h1><p>Theo dõi ngày trả, số ngày trễ hạn và thanh toán an toàn qua VNPay.</p></div>
      <div className={styles.headerArt} aria-hidden="true"><span>₫</span><i /></div>
    </header>

    <section className={styles.summary} aria-label="Tổng quan tiền phạt">
      <article className={styles.summaryCard}><span className={styles.summaryIcon}>!</span><div><small>Còn phải thanh toán</small><strong>{fines.isPending ? '—' : money(outstandingTotal)}</strong><span>Khoản phạt đã được ghi nhận</span></div></article>
      <article className={`${styles.summaryCard} ${styles.summaryWarm}`}><span className={styles.summaryIcon}>↗</span><div><small>Sách đang quá hạn</small><strong>{overdue.isPending ? '—' : overdueItems.length}</strong><span>{overdueItems.length ? `Ước tính ${money(estimateTotal)} theo chính sách hiện hành` : 'Bạn không có sách quá hạn'}</span></div></article>
    </section>

    {paymentError && <div className={styles.error}><ApiError error={paymentError} /></div>}

    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>ĐANG MƯỢN</p><h2>Sách quá hạn</h2><p>Phí hiển thị ở đây là ước tính cho đến khi thư viện nhận trả sách và ghi nhận khoản phạt.</p></div><Link to="/borrowings" className={styles.textLink}>Xem sách đang mượn <span aria-hidden="true">↗</span></Link></div>
      {overdue.isPending ? <div className={styles.state}>Đang tải tình trạng sách…</div> : overdue.error ? <ApiError error={overdue.error} onRetry={() => overdue.refetch()} /> : overdueItems.length === 0 ? <div className={styles.empty}><span>✓</span><strong>Không có sách quá hạn</strong><p>Các bản sao bạn đang mượn đều trong hạn hoặc đã được trả.</p></div> : <div className={styles.overdueList}>{overdueItems.map((item) => <article className={styles.overdueCard} key={item.borrowingDetailId}>
        <span className={styles.bookIcon} aria-hidden="true">▤</span><div className={styles.bookInfo}><strong>{item.bookTitle || 'Sách đang mượn'}</strong><span>Mã bản sao {item.copyCode || '—'} · Phiếu {String(item.borrowingId).slice(0, 8).toUpperCase()}</span></div><div className={styles.overdueDays}><strong>{item.overdueDays}</strong><span>ngày trễ hạn</span></div><div className={styles.estimate}><small>Phí dự kiến</small><strong>{item.estimatedAmount == null ? 'Chưa có chính sách' : money(item.estimatedAmount)}</strong></div><span className={styles.dueDate}>Hạn trả {date(item.dueDate)}</span>
      </article>)}</div>}
    </section>

    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>KHOẢN ĐÃ GHI NHẬN</p><h2>Khoản phạt cần thanh toán</h2><p>Thanh toán thành công sẽ cập nhật số dư còn lại của khoản phạt về 0 đồng.</p></div><span className={styles.count}>{items.length} khoản</span></div>
      {fines.isPending ? <div className={styles.state}>Đang tải khoản phạt…</div> : fines.error ? <ApiError error={fines.error} onRetry={() => fines.refetch()} /> : items.length === 0 ? <div className={styles.empty}><span>✓</span><strong>Bạn chưa có khoản phạt</strong><p>Nếu sách đang quá hạn, thư viện sẽ ghi nhận khoản phạt khi tiếp nhận trả sách.</p></div> : <div className={styles.fineList}>{items.map((fine) => {
        const unpaid = Number(fine.outstandingAmount) > 0 && fine.status !== 'Waived';
        return <article className={styles.fineCard} key={fine.id}>
          <div className={styles.fineTop}><span className={`${styles.fineType} ${fine.fineType === 'Overdue' ? styles.typeLate : ''}`}>{fine.fineType === 'Overdue' ? '◷' : '◇'} {fineName[fine.fineType] || fine.fineType}</span><span className={`${styles.status} ${fine.pendingAmount > 0 ? styles.statusPending : unpaid ? styles.statusDue : styles.statusPaid}`}>{fine.status === 'Waived' ? 'Đã miễn' : fine.pendingAmount > 0 ? 'VNPay đang xác nhận' : unpaid ? 'Chưa thanh toán' : 'Đã thanh toán'}</span></div>
          <h3>{fine.bookTitle || 'Khoản phạt thư viện'}</h3><p className={styles.copyLine}>Bản sao {fine.copyCode || '—'} · Hạn trả {date(fine.dueDate)}</p>
          <div className={styles.fineMetrics}><div><small>Trễ hạn</small><strong>{fine.fineType === 'Overdue' ? `${fine.overdueDays} ngày` : '—'}</strong></div><div><small>Tổng khoản phạt</small><strong>{money(fine.amount)}</strong></div><div><small>Đã thanh toán</small><strong>{money(fine.paidAmount)}</strong></div></div>
          <footer className={styles.fineFooter}><div><small>{fine.pendingAmount > 0 ? 'Đang chờ xác nhận' : 'Còn phải trả'}</small><strong>{money(fine.outstandingAmount)}</strong></div>{unpaid && (fine.pendingAmount > 0 ? <span className={styles.pendingLabel}>Vui lòng chờ VNPay xác nhận</span> : <button type="button" className={styles.payButton} disabled={pay.isPending} onClick={() => { setPaymentError(null); pay.mutate(fine); }}>{pay.isPending ? 'Đang chuyển…' : 'Thanh toán VNPay'}</button>)}</footer>
        </article>;
      })}</div>}
    </section>
    <p className={styles.secureNote}><span aria-hidden="true">▣</span> Giao dịch được xác nhận từ VNPay. Trang này không lưu thông tin thẻ hoặc tài khoản ngân hàng.</p>
  </main>;
}
