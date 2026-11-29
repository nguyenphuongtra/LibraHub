import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authorsApi } from '../../catalog/api/authorsApi';
import { publishersApi } from '../../catalog/api/publishersApi';
import { categoriesApi } from '../../catalog/api/categoriesApi';
import { suppliersApi } from '../../acquisitions/api/suppliersApi';
import EmptyState from '../../../components/common/EmptyState';
import styles from './ManagementPages.module.css';
import Pagination from '../../../components/common/Pagination';

const tabs = [
  { key: 'authors', label: 'Tác giả', api: authorsApi, fields: ['name', 'nationality', 'bio'] },
  { key: 'publishers', label: 'Nhà xuất bản', api: publishersApi, fields: ['name', 'address', 'phone', 'email'] },
  { key: 'categories', label: 'Thể loại', api: categoriesApi, fields: ['name', 'description'] },
  { key: 'suppliers', label: 'Nhà cung cấp', api: suppliersApi, fields: ['name', 'contactPerson', 'address', 'phone', 'email'] },
];
const labels = { name: 'Tên', nationality: 'Quốc tịch', bio: 'Giới thiệu', address: 'Địa chỉ', phone: 'Điện thoại', email: 'Email', description: 'Mô tả', contactPerson: 'Người liên hệ' };
const blank = (fields) => Object.fromEntries(fields.map((field) => [field, '']));
const itemsOf = (data) => data?.items ?? (Array.isArray(data) ? data : []);

export default function CatalogManagementPage() {
  const client = useQueryClient();
  const [tabKey, setTabKey] = useState('authors');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank(tabs[0].fields));
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tab = tabs.find((item) => item.key === tabKey);
  const query = useQuery({ queryKey: ['management', 'catalog', tabKey], queryFn: ({ signal }) => tab.api.getAll({}, { signal }) });
  const mutation = useMutation({
    mutationFn: (payload) => editing ? tab.api.update(editing.id, { ...payload, ...(tabKey === 'suppliers' ? { status: editing.status } : {}) }) : tab.api.create(payload),
    onSuccess: async () => { setEditing(null); setForm(blank(tab.fields)); setError(''); setNotice('Đã lưu danh mục.'); await Promise.all([client.invalidateQueries({ queryKey: ['management', 'catalog'] }), client.invalidateQueries({ queryKey: ['management', tabKey] }), client.invalidateQueries({ queryKey: ['management', 'authors'] }), client.invalidateQueries({ queryKey: ['management', 'publishers'] }), client.invalidateQueries({ queryKey: ['management', 'books'] })]); },
    onError: (e) => setError(e.response?.data?.message || 'Không thể lưu danh mục.'),
  });
  const remove = useMutation({ mutationFn: (id) => tab.api.remove(id), onSuccess: async () => { setNotice('Đã ngừng sử dụng danh mục.'); setError(''); await client.invalidateQueries({ queryKey: ['management', 'catalog'] }); await client.invalidateQueries({ queryKey: ['management', tabKey] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể xóa danh mục đang được sử dụng.') });
  const rows = useMemo(() => itemsOf(query.data), [query.data]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);
  function startEdit(item) { setEditing(item); setForm(Object.fromEntries(tab.fields.map((field) => [field, item[field] ?? '']))); setError(''); }
  function switchTab(key) { setTabKey(key); setPage(1); setEditing(null); setForm(blank(tabs.find((item) => item.key === key).fields)); setError(''); setNotice(''); }
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>DANH MỤC NỀN</span><h1>Quản lý danh mục</h1><p>Tổ chức dữ liệu dùng chung cho sách, nhập kho và tra cứu.</p></div></header>
    <div className={styles.tabs} role="tablist" aria-label="Loại danh mục">{tabs.map((item) => <button key={item.key} role="tab" aria-selected={tabKey === item.key} className={tabKey === item.key ? styles.active : ''} onClick={() => switchTab(item.key)}>{item.label}</button>)}</div>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <section className={styles.panel} aria-label={`Thêm hoặc sửa ${tab.label.toLowerCase()}`}><strong style={{ flex: '1 1 100%' }}>{editing ? `Cập nhật ${tab.label.toLowerCase()}` : `Thêm ${tab.label.toLowerCase()}`}</strong><form className={styles.formGrid} style={{ flexBasis: '100%' }} onSubmit={(event) => { event.preventDefault(); mutation.mutate(Object.fromEntries(tab.fields.map((field) => [field, form[field].trim() || null]))); }}>
      {tab.fields.map((field) => <label key={field} className={`${styles.field} ${field === 'bio' || field === 'description' || field === 'address' ? styles.wide : ''}`}>{labels[field]}{field === 'bio' || field === 'description' || field === 'address' ? <textarea maxLength={field === 'description' ? 500 : field === 'address' ? 255 : undefined} rows="2" value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} /> : <input required={field === 'name'} maxLength={field === 'name' ? 150 : field === 'nationality' ? 60 : field === 'phone' ? 20 : field === 'email' ? 255 : field === 'contactPerson' ? 100 : undefined} type={field === 'email' ? 'email' : 'text'} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />}</label>)}
      <div className={`${styles.formActions} ${styles.wide}`}><button type="button" className={styles.quietButton} disabled={!editing || mutation.isPending} onClick={() => { setEditing(null); setForm(blank(tab.fields)); }}>Làm mới</button><button className={styles.button} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm danh mục'}</button></div>
    </form></section>
    {query.isPending ? <div className={styles.loading}>Đang tải {tab.label.toLowerCase()}…</div> : query.error ? <div className={styles.error}>Không tải được danh mục. <button className={styles.quietButton} onClick={() => query.refetch()}>Thử lại</button></div> : rows.length === 0 ? <EmptyState title={`Chưa có ${tab.label.toLowerCase()}`} description="Thêm danh mục đầu tiên bằng biểu mẫu phía trên." /> : <><div className={styles.tableWrap}><table className={styles.table}><thead><tr>{tab.fields.map((field) => <th key={field}>{labels[field]}</th>)}<th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{pagedRows.map((item) => { const active = item.isActive ?? item.status ?? true; return <tr key={item.id}>{tab.fields.map((field) => <td key={field}>{item[field] || '—'}</td>)}<td><span className={`${styles.badge} ${active ? styles.good : styles.warn}`}>{active ? 'Đang dùng' : 'Ngừng dùng'}</span></td><td><div className={styles.actions}><button className={styles.quietButton} onClick={() => startEdit(item)}>Sửa</button><button className={styles.dangerButton} disabled={!active || remove.isPending} title="Ngừng sử dụng danh mục" onClick={() => { if (window.confirm(`Ngừng sử dụng ${tab.label.toLowerCase()} này? Nếu đang được sách hoặc phiếu nhập tham chiếu, hệ thống sẽ từ chối.`)) remove.mutate(item.id); }}>Ngừng dùng</button></div></td></tr>; })}</tbody></table></div><Pagination page={page} pageCount={pageCount} from={(page - 1) * pageSize + 1} to={Math.min(page * pageSize, rows.length)} total={rows.length} pageSize={pageSize} pageSizes={[10, 25, 50]} itemLabel={tab.label.toLowerCase()} sizeLabel="mục / trang" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} /></>}
  </main>;
}
