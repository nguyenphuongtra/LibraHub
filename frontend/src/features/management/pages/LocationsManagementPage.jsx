import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import EmptyState from '../../../components/common/EmptyState';
import styles from './ManagementPages.module.css';
import Pagination from '../../../components/common/Pagination';

const blank = { code: '', description: '', status: true };
export default function LocationsManagementPage() {
  const client = useQueryClient();
  const [editing, setEditing] = useState(null); const [form, setForm] = useState(blank); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10);
  const query = useQuery({ queryKey: ['management', 'locations'], queryFn: ({ signal }) => locationsApi.getAll({ signal }) });
  const mutation = useMutation({ mutationFn: (payload) => editing ? locationsApi.update(editing.id, payload) : locationsApi.create(payload), onSuccess: async () => { setEditing(null); setForm(blank); setError(''); setNotice('Đã lưu vị trí kho.'); await client.invalidateQueries({ queryKey: ['management', 'locations'] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể lưu vị trí.') });
  const remove = useMutation({ mutationFn: (id) => locationsApi.remove(id), onSuccess: async () => { setNotice('Đã ngừng sử dụng vị trí.'); setError(''); await client.invalidateQueries({ queryKey: ['management', 'locations'] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể ngừng sử dụng vị trí.') });
  const rows = query.data ?? [];
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);
  function edit(item) { setEditing(item); setForm({ code: item.code, description: item.description || '', status: item.status }); setError(''); }
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>KHO THƯ VIỆN</span><h1>Vị trí lưu trữ</h1><p>Quản lý mã kệ, khu vực và trạng thái sử dụng.</p></div></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <section className={styles.panel}><strong style={{ flex: '1 1 100%' }}>{editing ? 'Cập nhật vị trí' : 'Thêm vị trí'}</strong><form className={styles.formGrid} style={{ flexBasis: '100%' }} onSubmit={(event) => { event.preventDefault(); mutation.mutate({ code: form.code.trim(), description: form.description.trim() || null, ...(editing ? { status: form.status } : {}) }); }}>
      <label className={styles.field}>Mã vị trí *<input required maxLength="30" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="VD: A-01-03" /></label><label className={`${styles.field} ${styles.wide}`}>Mô tả<input maxLength="255" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Khu, dãy hoặc ghi chú vị trí" /></label>{editing && <label className={styles.field}>Trạng thái<select value={String(form.status)} onChange={(event) => setForm({ ...form, status: event.target.value === 'true' })}><option value="true">Đang sử dụng</option><option value="false">Ngừng sử dụng</option></select></label>}
      <div className={`${styles.formActions} ${styles.wide}`}><button type="button" className={styles.quietButton} disabled={!editing || mutation.isPending} onClick={() => { setEditing(null); setForm(blank); }}>Làm mới</button><button className={styles.button} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm vị trí'}</button></div>
    </form></section>
    {query.isPending ? <div className={styles.loading}>Đang tải vị trí…</div> : query.error ? <div className={styles.error}>Không tải được vị trí. <button className={styles.quietButton} onClick={() => query.refetch()}>Thử lại</button></div> : rows.length === 0 ? <EmptyState title="Chưa có vị trí kho" description="Thêm mã kệ hoặc khu vực để gán cho bản sao." /> : <><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Mã vị trí</th><th>Mô tả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{pagedRows.map((item) => <tr key={item.id}><td><strong>{item.code}</strong></td><td>{item.description || '—'}</td><td><span className={`${styles.badge} ${item.status ? styles.good : styles.warn}`}>{item.status ? 'Đang sử dụng' : 'Ngừng sử dụng'}</span></td><td><div className={styles.actions}><button className={styles.quietButton} onClick={() => edit(item)}>Sửa</button><button className={styles.dangerButton} disabled={!item.status || remove.isPending} onClick={() => { if (window.confirm('Ngừng sử dụng vị trí này? Các bản sao đang lưu tại đây sẽ giữ nguyên lịch sử, nhưng không thể gán mới.')) remove.mutate(item.id); }}>Ngừng dùng</button></div></td></tr>)}</tbody></table></div><Pagination page={page} pageCount={pageCount} from={(page - 1) * pageSize + 1} to={Math.min(page * pageSize, rows.length)} total={rows.length} pageSize={pageSize} pageSizes={[10, 25, 50]} itemLabel="vị trí" sizeLabel="mục / trang" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} /></>}
  </main>;
}
