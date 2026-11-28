import { useMemo, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { useBorrowingPolicies, useFinePolicies, useMembershipOptions, useRemoveBorrowingPolicy, useRemoveFinePolicy, useSaveBorrowingPolicy, useSaveFinePolicy } from '../hooks/usePolicies';
import styles from '../../management/pages/ManagementPages.module.css';
import { EditIcon } from '../../../components/ui/icons';

const size = 20;
const active = (x) => x?.items ?? [];
const date = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(`${value}${String(value).length === 10 ? 'T00:00:00' : ''}`)) : '—';
const money = (value) => `${Number(value || 0).toLocaleString('vi-VN')} ₫`;
const friendly = (error) => error?.response?.data?.message || error?.response?.data?.title || 'Không thể lưu chính sách.';
const today = new Date().toISOString().slice(0, 10);

function PolicyDialog({ kind, policy, memberships, mutation, onClose }) {
  const borrowing = kind === 'borrowing';
  const [form, setForm] = useState(borrowing ? {
    membershipId: policy?.membershipId || '', maxBooks: policy?.maxBooks ?? 5, borrowDays: policy?.borrowDays ?? 14,
    maxRenewals: policy?.maxRenewals ?? 1, effectiveFrom: policy?.effectiveFrom || today, effectiveTo: policy?.effectiveTo || '', status: policy?.status ?? true,
  } : {
    fineType: policy?.fineType || 'Overdue', membershipId: policy?.membershipId || '', amountPerDay: policy?.amountPerDay ?? 0,
    fixedAmount: policy?.fixedAmount ?? 0, effectiveFrom: policy?.effectiveFrom || today, effectiveTo: policy?.effectiveTo || '', status: policy?.status ?? true,
  });
  const [error, setError] = useState(''); const [fieldErrors, setFieldErrors] = useState({});
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  function submit(event) {
    event.preventDefault(); const errors = {};
    if (!form.membershipId) errors.membershipId = 'Chọn hạng thẻ.';
    if (!form.effectiveFrom) errors.effectiveFrom = 'Chọn ngày bắt đầu hiệu lực.';
    if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) errors.effectiveTo = 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.';
    if (borrowing) {
      if (Number(form.maxBooks) < 1 || Number(form.maxBooks) > 10000) errors.maxBooks = 'Giới hạn từ 1 đến 10.000.';
      if (Number(form.borrowDays) < 1 || Number(form.borrowDays) > 3650) errors.borrowDays = 'Giới hạn từ 1 đến 3.650 ngày.';
      if (Number(form.maxRenewals) < 0 || Number(form.maxRenewals) > 100) errors.maxRenewals = 'Giới hạn từ 0 đến 100 lần.';
    } else if ([form.amountPerDay, form.fixedAmount].some((x) => Number(x) < 0 || Number(x) > 99999999.99)) errors.amountPerDay = 'Giá trị tiền phải từ 0 đến 99.999.999,99.';
    setFieldErrors(errors); if (Object.keys(errors).length) return;
    const payload = borrowing ? {
      membershipId: form.membershipId, maxBooks: Number(form.maxBooks), borrowDays: Number(form.borrowDays), maxRenewals: Number(form.maxRenewals),
      effectiveFrom: form.effectiveFrom, effectiveTo: form.effectiveTo || null, status: form.status,
    } : {
      fineType: form.fineType, membershipId: form.membershipId, amountPerDay: Number(form.amountPerDay), fixedAmount: Number(form.fixedAmount),
      effectiveFrom: form.effectiveFrom, effectiveTo: form.effectiveTo || null, status: form.status,
    };
    setError(''); mutation.mutate({ id: policy?.id, payload }, { onSuccess: onClose, onError: (e) => setError(friendly(e)) });
  }
  const numberField = (name, label, min, max) => <label className={styles.field}>{label}<input required type="number" min={min} max={max} step={borrowing ? 1 : '.01'} value={form[name]} disabled={!borrowing && form.fineType === 'Renewal' && name === 'amountPerDay'} onChange={(e) => set(name, e.target.value)} />{fieldErrors[name] && <small>{fieldErrors[name]}</small>}</label>;
  return <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="policy-dialog-title"><h2 id="policy-dialog-title">{policy ? 'Chỉnh sửa' : 'Tạo'} {borrowing ? 'chính sách mượn' : 'chính sách phạt'}</h2>{error && <div role="alert" className={styles.error}>{error}</div>}<form onSubmit={submit}><div className={styles.formGrid}>
    {!borrowing && <label className={styles.field}>Loại khoản thu<select value={form.fineType} onChange={(e) => { set('fineType', e.target.value); if (e.target.value === 'Renewal') set('amountPerDay', 0); }}><option value="Overdue">Quá hạn</option><option value="Damaged">Hư hỏng</option><option value="Lost">Mất sách</option><option value="Renewal">Phí gia hạn</option></select></label>}
    <label className={`${styles.field} ${borrowing ? styles.wide : ''}`}>Hạng thẻ<select required value={form.membershipId} onChange={(e) => set('membershipId', e.target.value)}><option value="">Chọn hạng thẻ</option>{memberships.filter((x) => x.status).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>{fieldErrors.membershipId && <small>{fieldErrors.membershipId}</small>}</label>
    {borrowing ? <>{numberField('maxBooks', 'Số sách tối đa', 1, 10000)}{numberField('borrowDays', 'Thời hạn mượn (ngày)', 1, 3650)}{numberField('maxRenewals', 'Số lần gia hạn tối đa', 0, 100)}</> : <>{numberField('amountPerDay', 'Tiền phạt mỗi ngày (₫)', 0, 99999999.99)}{numberField('fixedAmount', form.fineType === 'Renewal' ? 'Phí mỗi lần gia hạn (₫)' : 'Tiền phạt cố định (₫)', 0, 99999999.99)}</>}
    <label className={styles.field}>Hiệu lực từ<input required type="date" value={form.effectiveFrom} onChange={(e) => set('effectiveFrom', e.target.value)} />{fieldErrors.effectiveFrom && <small>{fieldErrors.effectiveFrom}</small>}</label><label className={styles.field}>Hiệu lực đến<input type="date" min={form.effectiveFrom} value={form.effectiveTo} onChange={(e) => set('effectiveTo', e.target.value)} />{fieldErrors.effectiveTo && <small>{fieldErrors.effectiveTo}</small>}</label>
    <label className={`${styles.field} ${styles.wide}`}>Trạng thái<select value={String(form.status)} onChange={(e) => set('status', e.target.value === 'true')}><option value="true">Đang áp dụng</option><option value="false">Ngừng áp dụng</option></select></label>
    </div><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={onClose}>Hủy</button><button className={styles.button} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : 'Lưu chính sách'}</button></div></form></section></div>;
}

export default function PoliciesManagementPage() {
  const { user } = useAuth(); const isAdmin = user?.role === 'Admin';
  const [tab, setTab] = useState('borrowing'); const [page, setPage] = useState(1); const [membershipId, setMembershipId] = useState(''); const [status, setStatus] = useState(''); const [fineType, setFineType] = useState(''); const [dialogPolicy, setDialogPolicy] = useState(undefined); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const membershipQuery = useMembershipOptions(); const memberships = active(membershipQuery.data);
  const borrowingQuery = useBorrowingPolicies({ page, pageSize: size, membershipId: membershipId || undefined, status: status === '' ? undefined : status === 'true' });
  const fineQuery = useFinePolicies({ page, pageSize: size, membershipId: membershipId || undefined, status: status === '' ? undefined : status === 'true', fineType: fineType || undefined });
  const saveBorrowing = useSaveBorrowingPolicy(); const deleteBorrowing = useRemoveBorrowingPolicy(); const saveFine = useSaveFinePolicy(); const deleteFine = useRemoveFinePolicy();
  const data = tab === 'borrowing' ? borrowingQuery : fineQuery; const rows = active(data.data); const membershipName = useMemo(() => new Map(memberships.map((m) => [m.id, m.name])), [memberships]);
  const mutation = tab === 'borrowing' ? saveBorrowing : saveFine;
  const onSaved = () => { setDialogPolicy(undefined); setNotice(`Đã lưu ${tab === 'borrowing' ? 'chính sách mượn' : 'chính sách phạt'}.`); };
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>QUẢN TRỊ HỆ THỐNG</span><h1>Chính sách thư viện</h1><p>Quản lý điều kiện mượn và mức phạt theo hạng thẻ.</p></div>{isAdmin && <button className={styles.button} onClick={() => { mutation.reset(); setError(''); setDialogPolicy(null); }}>＋ Tạo {tab === 'borrowing' ? 'chính sách mượn' : 'chính sách phạt'}</button>}</header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <nav className={styles.tabs} aria-label="Loại chính sách"><button className={tab === 'borrowing' ? styles.active : ''} onClick={() => { setTab('borrowing'); setPage(1); setError(''); }}>Chính sách mượn</button><button className={tab === 'fine' ? styles.active : ''} onClick={() => { setTab('fine'); setPage(1); setError(''); }}>Chính sách phạt</button></nav>
    <section className={styles.filters}><label className={styles.field}>Hạng thẻ<select value={membershipId} onChange={(e) => { setMembershipId(e.target.value); setPage(1); }}><option value="">Tất cả hạng thẻ</option>{memberships.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label className={styles.field}>Trạng thái<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="true">Đang áp dụng</option><option value="false">Ngừng áp dụng</option></select></label>{tab === 'fine' && <label className={styles.field}>Loại khoản thu<select value={fineType} onChange={(e) => { setFineType(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Overdue">Quá hạn</option><option value="Damaged">Hư hỏng</option><option value="Lost">Mất sách</option><option value="Renewal">Phí gia hạn</option></select></label>}</section>
    {membershipQuery.error ? <ApiError error={membershipQuery.error} onRetry={() => membershipQuery.refetch()} /> : data.error ? <ApiError error={data.error} onRetry={() => data.refetch()} /> : data.isPending || membershipQuery.isPending ? <div className={styles.loading} aria-busy="true">Đang tải chính sách…</div> : rows.length === 0 ? <EmptyState title="Chưa có chính sách phù hợp" description="Điều chỉnh bộ lọc hoặc tạo chính sách mới." action={isAdmin ? <button className={styles.button} onClick={() => setDialogPolicy(null)}>Tạo chính sách</button> : undefined} /> : <>
      <div className={styles.tableWrap}><table className={styles.table}>{tab === 'borrowing' ? <><thead><tr><th>Hạng thẻ</th><th>Số sách tối đa</th><th>Ngày mượn</th><th>Gia hạn tối đa</th><th>Thời gian hiệu lực</th><th>Trạng thái</th>{isAdmin && <th>Thao tác</th>}</tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><span className={styles.cellTitle}>{membershipName.get(p.membershipId) || p.membershipId}</span></td><td>{p.maxBooks}</td><td>{p.borrowDays}</td><td>{p.maxRenewals}</td><td>{date(p.effectiveFrom)} – {p.effectiveTo ? date(p.effectiveTo) : 'Không giới hạn'}</td><td><span className={`${styles.badge} ${p.status ? styles.good : styles.warn}`}>{p.status ? 'Đang áp dụng' : 'Ngừng áp dụng'}</span></td>{isAdmin && <td><div className={styles.actions}><button type="button" className={styles.iconAction} aria-label="Chỉnh sửa chính sách mượn" title="Chỉnh sửa" onClick={() => { saveBorrowing.reset(); setDialogPolicy(p); }}><EditIcon /></button><button type="button" className={styles.dangerButton} onClick={() => { if (window.confirm('Ngừng hiệu lực chính sách này? Bản ghi sẽ được soft-delete theo API.')) deleteBorrowing.mutate(p.id, { onSuccess: () => setNotice('Đã ngừng chính sách mượn.'), onError: (e) => setError(friendly(e)) }); }}>Ngừng</button></div></td>}</tr>)}</tbody></> : <><thead><tr><th>Hạng thẻ</th><th>Loại khoản thu</th><th>Phạt mỗi ngày</th><th>Phí cố định</th><th>Thời gian hiệu lực</th><th>Trạng thái</th>{isAdmin && <th>Thao tác</th>}</tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><span className={styles.cellTitle}>{membershipName.get(p.membershipId) || p.membershipId}</span></td><td>{({ Overdue: 'Quá hạn', Damaged: 'Hư hỏng', Lost: 'Mất sách', Renewal: 'Phí gia hạn' })[p.fineType] || p.fineType}</td><td>{money(p.amountPerDay)}</td><td>{money(p.fixedAmount)}</td><td>{date(p.effectiveFrom)} – {p.effectiveTo ? date(p.effectiveTo) : 'Không giới hạn'}</td><td><span className={`${styles.badge} ${p.status ? styles.good : styles.warn}`}>{p.status ? 'Đang áp dụng' : 'Ngừng áp dụng'}</span></td>{isAdmin && <td><div className={styles.actions}><button type="button" className={styles.iconAction} aria-label="Chỉnh sửa chính sách phạt" title="Chỉnh sửa" onClick={() => { saveFine.reset(); setDialogPolicy(p); }}><EditIcon /></button><button type="button" className={styles.dangerButton} onClick={() => { if (window.confirm('Ngừng hiệu lực chính sách này? Bản ghi sẽ được soft-delete theo API.')) deleteFine.mutate(p.id, { onSuccess: () => setNotice('Đã ngừng chính sách phạt.'), onError: (e) => setError(friendly(e)) }); }}>Ngừng</button></div></td>}</tr>)}</tbody></>}</table></div>
      <Pagination page={data.data.pageNumber ?? page} pageCount={data.data.totalPages ?? 0} from={data.data.totalCount ? (page - 1) * size + 1 : 0} to={Math.min(page * size, data.data.totalCount ?? 0)} total={data.data.totalCount ?? 0} pageSize={size} pageSizes={[20, 50]} itemLabel="chính sách" sizeLabel="chính sách / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
    </>}
    {dialogPolicy !== undefined && isAdmin && <PolicyDialog kind={tab} policy={dialogPolicy} memberships={memberships} mutation={mutation} onClose={onSaved} />}
  </main>;
}
