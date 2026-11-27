import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { booksApi } from '../../catalog/api/booksApi';
import { importDetailsApi } from '../../acquisitions/api/importDetailsApi';
import { importReceiptsApi } from '../../acquisitions/api/importReceiptsApi';
import { suppliersApi } from '../../acquisitions/api/suppliersApi';
import EmptyState from '../../../components/common/EmptyState';
import styles from './ManagementPages.module.css';
import { ViewIcon } from '../../../components/ui/icons';

const arr = (data) => data?.items ?? (Array.isArray(data) ? data : []);
const money = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`;
const date = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value)) : '—';
const blank = { supplierId: '', receiptCode: '', importDate: new Date().toISOString().slice(0, 10), totalAmount: '0', note: '' };

export default function AcquisitionsManagementPage() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [selected, setSelected] = useState(''); const [formOpen, setFormOpen] = useState(false); const [form, setForm] = useState(blank); const [detailForm, setDetailForm] = useState({ bookId: '', quantity: '1', unitPrice: '0' }); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const receipts = useQuery({ queryKey: ['management', 'import-receipts'], queryFn: ({ signal }) => importReceiptsApi.getAll({ signal }) });
  const suppliers = useQuery({ queryKey: ['management', 'suppliers'], queryFn: ({ signal }) => suppliersApi.getAll({ signal }) });
  const details = useQuery({ queryKey: ['management', 'import-details', selected], queryFn: ({ signal }) => importDetailsApi.getAll({ importReceiptId: selected }, { signal }), enabled: Boolean(selected) });
  const books = useQuery({ queryKey: ['management', 'book-options'], queryFn: ({ signal }) => booksApi.getAll({ page: 1, pageSize: 100 }, { signal }) });
  const supplierMap = useMemo(() => new Map(arr(suppliers.data).map((x) => [x.id, x.name])), [suppliers.data]);
  const createReceipt = useMutation({ mutationFn: (payload) => importReceiptsApi.create(payload), onSuccess: async (created) => { setFormOpen(false); setForm(blank); setSelected(created.id); setError(''); setNotice('Đã tạo phiếu nhập.'); await client.invalidateQueries({ queryKey: ['management', 'import-receipts'] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể tạo phiếu nhập.') });
  const createDetail = useMutation({ mutationFn: (payload) => importDetailsApi.create(payload), onSuccess: async () => { setDetailForm({ bookId: '', quantity: '1', unitPrice: '0' }); setError(''); setNotice('Đã thêm đầu sách vào phiếu nhập.'); await client.invalidateQueries({ queryKey: ['management', 'import-details', selected] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể thêm dòng sách.') });
  const rows = arr(receipts.data);
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>PHÁT TRIỂN BỘ SƯU TẬP</span><h1>Nhập sách</h1><p>Quản lý phiếu nhập và chi tiết các đầu sách đã tiếp nhận.</p></div><button className={styles.button} onClick={() => { setError(''); setFormOpen(true); }}>＋ Tạo phiếu nhập</button></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    {receipts.isPending ? <div className={styles.loading}>Đang tải phiếu nhập…</div> : receipts.error ? <div className={styles.error}>Không tải được phiếu nhập. <button className={styles.quietButton} onClick={() => receipts.refetch()}>Thử lại</button></div> : rows.length === 0 ? <EmptyState title="Chưa có phiếu nhập" description="Tạo phiếu nhập mới để lưu thông tin tiếp nhận sách." action={<button className={styles.button} onClick={() => setFormOpen(true)}>Tạo phiếu nhập</button>} /> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Mã phiếu</th><th>Nhà cung cấp</th><th>Ngày nhập</th><th>Người tạo</th><th>Tổng giá trị</th><th>Ghi chú</th><th></th></tr></thead><tbody>{rows.map((r) => <tr key={r.id} onClick={() => setSelected(r.id)} style={{ cursor: 'pointer', background: selected === r.id ? '#f1f7fd' : undefined }}><td><span className={styles.cellTitle}>{r.receiptCode}</span><small>{r.id.slice(0, 8)}</small></td><td>{r.supplierName || supplierMap.get(r.supplierId) || '—'}</td><td>{date(r.importDate)}</td><td>{r.createdByName || r.createdBy || '—'}</td><td><strong>{money(r.totalAmount)}</strong></td><td>{r.note || '—'}</td><td><button type="button" className={styles.iconAction} aria-label={`Chi tiết phiếu ${r.receiptCode}`} title="Chi tiết" onClick={(e) => { e.stopPropagation(); setSelected(r.id); }}><ViewIcon /></button></td></tr>)}</tbody></table></div>}
    {selected && <section className={styles.panel} aria-label="Chi tiết phiếu nhập"><div style={{ flex: 1 }}><strong>Chi tiết phiếu nhập</strong><small style={{ display: 'block', color: '#718096', marginTop: 4 }}>{rows.find((x) => x.id === selected)?.receiptCode || selected}</small></div><button className={styles.quietButton} onClick={() => setSelected('')}>Đóng chi tiết</button>
      {details.isPending ? <span>Đang tải…</span> : details.error ? <span className={styles.error}>Không tải được chi tiết.</span> : arr(details.data).length === 0 ? <span>Phiếu này chưa có dòng sách.</span> : <div className={styles.tableWrap} style={{ flexBasis: '100%' }}><table className={styles.table}><thead><tr><th>Đầu sách</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>{arr(details.data).map((d) => <tr key={d.id}><td>{d.bookTitle || d.bookId}</td><td>{d.quantity}</td><td>{money(d.unitPrice)}</td><td>{money(d.totalPrice)}</td></tr>)}</tbody></table></div>}
      <form className={styles.formGrid} style={{ flexBasis: '100%' }} onSubmit={(e) => { e.preventDefault(); createDetail.mutate({ importReceiptId: selected, bookId: detailForm.bookId, quantity: Number(detailForm.quantity), unitPrice: Number(detailForm.unitPrice) }); }}>
        <label className={`${styles.field} ${styles.wide}`}>Đầu sách<select required value={detailForm.bookId} onChange={(e) => setDetailForm({ ...detailForm, bookId: e.target.value })}><option value="">Chọn đầu sách</option>{arr(books.data).map((b) => <option key={b.id} value={b.id}>{b.title} · {b.isbn}</option>)}</select></label>
        <label className={styles.field}>Số lượng<input required type="number" min="1" step="1" value={detailForm.quantity} onChange={(e) => setDetailForm({ ...detailForm, quantity: e.target.value })} /></label><label className={styles.field}>Đơn giá (₫)<input required type="number" min="0" max="99999999.99" step="0.01" value={detailForm.unitPrice} onChange={(e) => setDetailForm({ ...detailForm, unitPrice: e.target.value })} /></label><button className={styles.button} disabled={createDetail.isPending || !detailForm.bookId}>{createDetail.isPending ? 'Đang thêm…' : 'Thêm dòng sách'}</button>
      </form>
    </section>}
    {formOpen && <div className={styles.modalBackdrop} role="presentation"><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="receipt-title"><h2 id="receipt-title">Tạo phiếu nhập</h2><form onSubmit={(e) => { e.preventDefault(); createReceipt.mutate({ supplierId: form.supplierId, receiptCode: form.receiptCode.trim(), importDate: new Date(`${form.importDate}T00:00:00`).toISOString(), createdBy: user?.id, totalAmount: Number(form.totalAmount), note: form.note.trim() || null }); }}><div className={styles.formGrid}>
      <label className={`${styles.field} ${styles.wide}`}>Nhà cung cấp<select required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}><option value="">Chọn nhà cung cấp</option>{arr(suppliers.data).filter((s) => s.status).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className={styles.field}>Mã phiếu<input required maxLength="30" value={form.receiptCode} onChange={(e) => setForm({ ...form, receiptCode: e.target.value })} /></label><label className={styles.field}>Ngày nhập<input required type="date" value={form.importDate} onChange={(e) => setForm({ ...form, importDate: e.target.value })} /></label>
      <label className={styles.field}>Tổng giá trị (₫)<input required type="number" min="0" step="0.01" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} /></label><label className={styles.field}>Ghi chú<input maxLength="500" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
      <div className={`${styles.wide} ${styles.notice}`}>Sau khi tạo phiếu, thêm từng đầu sách và số lượng trong phần chi tiết phiếu. Hiện có {arr(books.data).length} đầu sách trong danh mục.</div>
    </div><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={() => setFormOpen(false)}>Đóng</button><button className={styles.button} disabled={createReceipt.isPending || !arr(suppliers.data).some((s) => s.status)}>{createReceipt.isPending ? 'Đang lưu…' : 'Lưu phiếu nhập'}</button></div></form></section></div>}
  </main>;
}
