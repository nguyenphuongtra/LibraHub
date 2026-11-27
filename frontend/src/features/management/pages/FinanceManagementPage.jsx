import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { finesApi } from '../../finance/api/finesApi';
import { borrowingsApi } from '../../circulation/api/borrowingsApi';
import FineAssessmentsPanel from '../../finance/components/FineAssessmentsPanel';
import { paymentsApi } from '../../finance/api/paymentsApi';
import { membershipsApi } from '../../finance/api/membershipsApi';
import { borrowingPoliciesApi } from '../../finance/api/borrowingPoliciesApi';
import { finePoliciesApi } from '../../finance/api/finePoliciesApi';
import styles from './ManagementPages.module.css';

const size = 20; const arr = (data) => data?.items ?? (Array.isArray(data) ? data : []);
const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`;
const date = (n) => n ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(n)) : '—';
const errorMessage = (e, text) => e.response?.data?.message || text;

async function fetchAllBorrowings(signal) {
  const first = await borrowingsApi.getAll({ page: 1, pageSize: 100 }, { signal });
  const pages = [first];
  for (let page = 2; page <= (first.totalPages ?? 1); page += 1) {
    pages.push(await borrowingsApi.getAll({ page, pageSize: 100 }, { signal }));
  }
  return pages.flatMap((result) => result.items ?? []);
}

function PaymentDialog({ fine, onClose, onSaved }) {
  const [form, setForm] = useState({ amount: fine.outstandingAmount || '', paymentMethod: 'Cash', transactionCode: '', note: '' }); const [error, setError] = useState('');
  const mutation = useMutation({ mutationFn: () => paymentsApi.create({ fineId: fine.id, amount: Number(form.amount), paymentMethod: form.paymentMethod, transactionCode: form.transactionCode.trim(), note: form.note.trim() || null }), onSuccess: onSaved, onError: (e) => setError(errorMessage(e, 'Không thể ghi nhận thanh toán.')) });
  return <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="payment-title"><h2 id="payment-title">Ghi nhận thanh toán</h2><p style={{ color: '#718096', fontSize: 12 }}>Còn phải thu: <strong>{money(fine.outstandingAmount)}</strong></p>{error && <div className={styles.error}>{error}</div>}<form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}><div className={styles.formGrid}>
    <label className={styles.field}>Số tiền (₫)<input required type="number" min="0.01" max={fine.outstandingAmount} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label><label className={styles.field}>Phương thức<select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}><option>Cash</option><option>BankTransfer</option><option>Card</option></select></label>
    <label className={styles.field}>Mã giao dịch<input required maxLength="100" pattern="[A-Za-z0-9_-]+" value={form.transactionCode} onChange={(e) => setForm({ ...form, transactionCode: e.target.value })} /></label><label className={styles.field}>Ghi chú<input maxLength="255" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label></div><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={onClose}>Đóng</button><button className={styles.button} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : 'Xác nhận thanh toán'}</button></div></form></section></div>;
}

export default function FinanceManagementPage() {
  const { user } = useAuth(); const client = useQueryClient(); const isAdmin = user?.role === 'Admin';
  const [tab, setTab] = useState('fines'); const [page, setPage] = useState(1); const [fineStatus, setFineStatus] = useState(''); const [paymentFine, setPaymentFine] = useState(null); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const invalidate = async () => { await Promise.all(['fines', 'payments', 'fine-assessments'].map((key) => client.invalidateQueries({ queryKey: ['management', key] }))); };
  const fineQuery = useQuery({ queryKey: ['management', 'fines', page, fineStatus], queryFn: ({ signal }) => finesApi.getAll({ page, pageSize: size, status: fineStatus || undefined }, { signal }), enabled: tab === 'fines' });
  const borrowingLookup = useQuery({
    queryKey: ['management', 'fine-borrowing-lookup'],
    queryFn: ({ signal }) => fetchAllBorrowings(signal),
    enabled: tab === 'fines',
  });
  const paymentQuery = useQuery({ queryKey: ['management', 'payments', page], queryFn: ({ signal }) => paymentsApi.getAll({ page, pageSize: size }, { signal }), enabled: tab === 'payments' });
  const membershipQuery = useQuery({ queryKey: ['management', 'finance-memberships'], queryFn: ({ signal }) => membershipsApi.getAll({ page: 1, pageSize: 100 }, { signal }), enabled: tab === 'policies' });
  const borrowingQuery = useQuery({ queryKey: ['management', 'borrowing-policies'], queryFn: ({ signal }) => borrowingPoliciesApi.getAll({ page: 1, pageSize: 100 }, { signal }), enabled: tab === 'policies' });
  const finePolicyQuery = useQuery({ queryKey: ['management', 'fine-policies'], queryFn: ({ signal }) => finePoliciesApi.getAll({ page: 1, pageSize: 100 }, { signal }), enabled: tab === 'policies' });
  const voidPayment = useMutation({
    mutationFn: ({ id, reason }) => paymentsApi.void(id, { reason }),
    onSuccess: async () => {
      setError('');
      setNotice('Đã hủy giao dịch và backend đã tính lại số dư khoản phạt.');
      await invalidate();
    },
    onError: (failure) => setError(errorMessage(failure, 'Không thể hủy giao dịch.')),
  });
  const waive = useMutation({ mutationFn: ({ id, reason }) => finesApi.waive(id, { reason }), onSuccess: async () => { setNotice('Đã miễn khoản phạt.'); setError(''); await invalidate(); }, onError: (e) => setError(errorMessage(e, 'Không thể miễn khoản phạt.')) });
  const fines = arr(fineQuery.data); const payments = arr(paymentQuery.data);
  const borrowingDetailMap = useMemo(() => {
    const map = new Map();
    (borrowingLookup.data ?? []).forEach((borrowing) => {
      (borrowing.details ?? []).forEach((detail) => {
        map.set(detail.id, { borrowerName: borrowing.borrowerName, bookTitle: detail.bookTitle, borrowingId: borrowing.id });
      });
    });
    return map;
  }, [borrowingLookup.data]);
  const outstanding = useMemo(() => fines.reduce((sum, x) => sum + Number(x.outstandingAmount || 0), 0), [fines]);
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>THU CHI THƯ VIỆN</span><h1>Tài chính</h1><p>Theo dõi khoản phạt, giao dịch thanh toán và chính sách hội viên.</p></div></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <nav className={styles.tabs} aria-label="Khu vực tài chính"><button className={tab === 'fines' ? styles.active : ''} onClick={() => { setTab('fines'); setPage(1); }}>Khoản phạt</button><button className={tab === 'assessments' ? styles.active : ''} onClick={() => { setTab('assessments'); setPage(1); }}>Chờ đánh giá phí</button><button className={tab === 'payments' ? styles.active : ''} onClick={() => { setTab('payments'); setPage(1); }}>Thanh toán</button><button className={tab === 'policies' ? styles.active : ''} onClick={() => { setTab('policies'); setPage(1); }}>Chính sách & hạng thẻ</button></nav>
    {tab === 'fines' && <><section className={styles.summary}><div className={styles.metric}><small>Khoản phạt trang này</small><strong>{fines.length}</strong></div><div className={styles.metric}><small>Số dư còn phải thu trang này</small><strong>{money(outstanding)}</strong></div><label className={styles.field}>Trạng thái<select value={fineStatus} onChange={(e) => { setFineStatus(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Unpaid">Chưa thanh toán</option><option value="PartiallyPaid">Thanh toán một phần</option><option value="Paid">Đã thanh toán</option><option value="Waived">Đã miễn</option></select></label></section>
      {fineQuery.isPending ? <div className={styles.loading}>Đang tải khoản phạt…</div> : fineQuery.error ? <div className={styles.error}>Không tải được khoản phạt. <button className={styles.quietButton} onClick={() => fineQuery.refetch()}>Thử lại</button></div> : fines.length === 0 ? <EmptyState title="Không có khoản phạt" description="Các khoản phạt sẽ xuất hiện tại đây." /> : <><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Loại</th><th>Bạn đọc</th><th>Lý do</th><th>Ngày tạo</th><th>Tổng phạt</th><th>Đã thu</th><th>Còn lại</th><th>Trạng thái</th><th></th></tr></thead><tbody>{fines.map((f) => <tr key={f.id}><td>{f.fineType}</td><td>{borrowingDetailMap.get(f.borrowingDetailId)?.borrowerName || String(f.userId).slice(0, 8).toUpperCase()}<small>{String(f.userId).slice(0, 8).toUpperCase()}</small></td><td>{f.reason || '—'}<small>{borrowingDetailMap.get(f.borrowingDetailId)?.bookTitle || 'Chi tiết mượn #' + String(f.borrowingDetailId).slice(0, 8).toUpperCase()}</small></td><td>{date(f.createdAt)}</td><td>{money(f.amount)}</td><td>{money(f.paidAmount)}</td><td><strong>{money(f.outstandingAmount)}</strong></td><td><span className={`${styles.badge} ${f.status === 'Paid' || f.status === 'Waived' ? styles.good : styles.warn}`}>{f.status}</span></td><td><div className={styles.actions}>{Number(f.outstandingAmount) > 0 && <button className={styles.button} onClick={() => setPaymentFine(f)}>Thu tiền</button>}{isAdmin && f.status !== 'Paid' && f.status !== 'Waived' && <button className={styles.quietButton} onClick={() => { const reason = window.prompt('Lý do miễn khoản phạt:'); if (reason?.trim()) waive.mutate({ id: f.id, reason: reason.trim() }); }}>Miễn phạt</button>}</div></td></tr>)}</tbody></table></div><Pagination page={fineQuery.data.pageNumber ?? page} pageCount={fineQuery.data.totalPages ?? 0} from={fineQuery.data.totalCount ? (page - 1) * size + 1 : 0} to={Math.min(page * size, fineQuery.data.totalCount ?? 0)} total={fineQuery.data.totalCount ?? 0} pageSize={size} pageSizes={[20, 50]} itemLabel="khoản phạt" sizeLabel="khoản / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} /></>}
    </>}
    {tab === 'assessments' && <FineAssessmentsPanel />}
    {tab === 'payments' && (paymentQuery.isPending ? <div className={styles.loading}>Đang tải giao dịch…</div> : paymentQuery.error ? <div className={styles.error}>Không tải được giao dịch. <button className={styles.quietButton} onClick={() => paymentQuery.refetch()}>Thử lại</button></div> : payments.length === 0 ? <EmptyState title="Chưa có giao dịch" description="Giao dịch đã ghi nhận sẽ được lưu tại đây." /> : <><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Ngày thanh toán</th><th>Mã khoản phạt</th><th>Số tiền</th><th>Phương thức</th><th>Mã giao dịch</th><th>Trạng thái</th><th>Ghi chú</th><th>Thao tác</th></tr></thead><tbody>{payments.map((p) => <tr key={p.id}><td>{date(p.paymentDate)}</td><td>{p.fineId}</td><td><strong>{money(p.amount)}</strong></td><td>{p.paymentMethod}</td><td>{p.transactionCode}</td><td><span className={`${styles.badge} ${p.status === 'Completed' ? styles.good : styles.warn}`}>{p.status}</span></td><td>{p.note || '—'}</td><td>{isAdmin && p.status === 'Completed' ? <button className={styles.dangerButton} disabled={voidPayment.isPending} onClick={() => {
        const reason = window.prompt('Lý do hủy giao dịch (bắt buộc):');
        if (reason?.trim()) voidPayment.mutate({ id: p.id, reason: reason.trim() });
      }}>Hủy giao dịch</button> : '—'}</td></tr>)}</tbody></table></div><Pagination page={paymentQuery.data.pageNumber ?? page} pageCount={paymentQuery.data.totalPages ?? 0} from={paymentQuery.data.totalCount ? (page - 1) * size + 1 : 0} to={Math.min(page * size, paymentQuery.data.totalCount ?? 0)} total={paymentQuery.data.totalCount ?? 0} pageSize={size} pageSizes={[20, 50]} itemLabel="giao dịch" sizeLabel="giao dịch / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} /></>)}
    {tab === 'policies' && <><div className={styles.notice}>{isAdmin ? 'Quản lý chính sách và hạng thẻ được hỗ trợ qua API; màn hình hiện cung cấp tra cứu cấu hình.' : 'Librarian có quyền xem chính sách; thay đổi cấu hình chỉ dành cho Admin.'}</div>{[membershipQuery, borrowingQuery, finePolicyQuery].some((q) => q.isPending) ? <div className={styles.loading}>Đang tải chính sách…</div> : [membershipQuery, borrowingQuery, finePolicyQuery].some((q) => q.error) ? <div className={styles.error}>Không tải đủ dữ liệu chính sách.</div> : <><section className={styles.panel} style={{ display: 'block' }}><h2 style={{ fontSize: 15, margin: '0 0 10px' }}>Hạng thẻ</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Tên hạng</th><th>Trạng thái</th></tr></thead><tbody>{arr(membershipQuery.data).map((m) => <tr key={m.id}><td>{m.name}</td><td><span className={`${styles.badge} ${m.status ? styles.good : styles.warn}`}>{m.status ? 'Đang áp dụng' : 'Ngừng áp dụng'}</span></td></tr>)}</tbody></table></div></section><section className={styles.panel} style={{ display: 'block' }}><h2 style={{ fontSize: 15, margin: '0 0 10px' }}>Chính sách mượn</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Hạng thẻ</th><th>Số sách tối đa</th><th>Số ngày mượn</th><th>Gia hạn</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead><tbody>{arr(borrowingQuery.data).map((p) => <tr key={p.id}><td>{arr(membershipQuery.data).find((m) => m.id === p.membershipId)?.name || p.membershipId}</td><td>{p.maxBooks}</td><td>{p.borrowDays}</td><td>{p.maxRenewals}</td><td>{p.effectiveFrom} – {p.effectiveTo || '—'}</td><td>{p.status ? 'Đang áp dụng' : 'Ngừng áp dụng'}</td></tr>)}</tbody></table></div></section><section className={styles.panel} style={{ display: 'block' }}><h2 style={{ fontSize: 15, margin: '0 0 10px' }}>Chính sách phạt</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Loại</th><th>Hạng thẻ</th><th>Phí mỗi ngày</th><th>Phí cố định</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead><tbody>{arr(finePolicyQuery.data).map((p) => <tr key={p.id}><td>{p.fineType}</td><td>{arr(membershipQuery.data).find((m) => m.id === p.membershipId)?.name || p.membershipId}</td><td>{money(p.amountPerDay)}</td><td>{money(p.fixedAmount)}</td><td>{p.effectiveFrom} – {p.effectiveTo || '—'}</td><td>{p.status ? 'Đang áp dụng' : 'Ngừng áp dụng'}</td></tr>)}</tbody></table></div></section></>}</>}
    {paymentFine && <PaymentDialog fine={paymentFine} onClose={() => setPaymentFine(null)} onSaved={async () => { setPaymentFine(null); setNotice('Đã ghi nhận thanh toán.'); setError(''); await invalidate(); }} />}
  </main>;
}
