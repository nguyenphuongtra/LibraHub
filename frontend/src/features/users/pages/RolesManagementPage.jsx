import { useMemo, useState } from 'react';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { useDeleteRole, useRoleUserCounts, useRoles, useSaveRole } from '../hooks/useRoles';
import { DeleteIcon, EditIcon } from '../../../components/ui/icons';
import styles from '../../management/pages/ManagementPages.module.css';

const pageSize = 10;
const systemRoles = new Set(['admin', 'librarian', 'member']);
const date = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value)) : '—';
const getError = (error) => error?.response?.data?.message || error?.response?.data?.title || 'Không thể lưu vai trò. Vui lòng thử lại.';

function RoleDialog({ role, mutation, onClose }) {
  const [name, setName] = useState(role?.name ?? ''); const [description, setDescription] = useState(role?.description ?? '');
  const [errors, setErrors] = useState({}); const [serverError, setServerError] = useState('');
  function submit(event) {
    event.preventDefault(); const next = {};
    if (!name.trim()) next.name = 'Tên vai trò là bắt buộc.';
    if (name.trim().length > 50) next.name = 'Tên vai trò tối đa 50 ký tự.';
    if (description.length > 255) next.description = 'Mô tả tối đa 255 ký tự.';
    setErrors(next); if (Object.keys(next).length) return;
    setServerError(''); mutation.mutate({ id: role?.id, payload: { name: name.trim(), description: description.trim() || null } }, { onError: (error) => setServerError(getError(error)), onSuccess: onClose });
  }
  return <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="role-dialog-title"><h2 id="role-dialog-title">{role ? 'Chỉnh sửa vai trò' : 'Tạo vai trò'}</h2>{serverError && <div role="alert" className={styles.error}>{serverError}</div>}<form onSubmit={submit}><div className={styles.formGrid}>
    <label className={`${styles.field} ${styles.wide}`}>Tên vai trò<input required maxLength="50" autoFocus value={name} aria-invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Catalog Manager" />{errors.name && <small>{errors.name}</small>}</label>
    <label className={`${styles.field} ${styles.wide}`}>Mô tả<textarea maxLength="255" rows="3" value={description} aria-invalid={Boolean(errors.description)} onChange={(e) => setDescription(e.target.value)} placeholder="Mô tả ngắn về vai trò" />{errors.description && <small>{errors.description}</small>}</label>
    </div><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={onClose}>Hủy</button><button className={styles.button} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : 'Lưu vai trò'}</button></div></form></section></div>;
}

export default function RolesManagementPage() {
  const query = useRoles(); const roles = useMemo(() => query.data ?? [], [query.data]); const counts = useRoleUserCounts(roles); const save = useSaveRole(); const remove = useDeleteRole();
  const [search, setSearch] = useState(''); const [page, setPage] = useState(1); const [dialogRole, setDialogRole] = useState(undefined); const [notice, setNotice] = useState(''); const [deleteError, setDeleteError] = useState('');
  const filtered = useMemo(() => roles.filter((role) => `${role.name} ${role.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())), [roles, search]);
  const pageCount = Math.ceil(filtered.length / pageSize); const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>QUẢN TRỊ HỆ THỐNG</span><h1>Vai trò</h1><p>Quản lý các nhóm quyền hiện có trong LibraHub.</p></div><button className={styles.button} onClick={() => { save.reset(); setDialogRole(null); }}>＋ Tạo vai trò</button></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{deleteError && <div className={styles.error} role="alert">{deleteError}<button className={styles.quietButton} onClick={() => setDeleteError('')}>Đóng</button></div>}
    <section className={styles.filters}><label className={`${styles.field} ${styles.search}`}>Tìm vai trò<input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Tên hoặc mô tả" /></label></section>
    {query.isPending ? <div className={styles.loading} aria-busy="true">Đang tải vai trò…</div> : query.error ? <ApiError error={query.error} onRetry={() => query.refetch()} /> : visible.length === 0 ? <EmptyState title={search ? 'Không tìm thấy vai trò' : 'Chưa có vai trò'} description={search ? 'Thử từ khóa khác.' : 'Tạo vai trò để phân loại tài khoản hệ thống.'} /> : <>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Tên vai trò</th><th>Mô tả</th><th>Người dùng</th><th>Ngày tạo</th><th>Loại</th><th>Thao tác</th></tr></thead><tbody>{visible.map((role) => { const fixed = systemRoles.has(role.name.toLowerCase()); return <tr key={role.id}><td><span className={styles.cellTitle}>{role.name}</span><small>{role.id}</small></td><td>{role.description || '—'}</td><td><strong>{counts.data?.[role.id] ?? '—'}</strong></td><td>{date(role.createdAt)}</td><td><span className={`${styles.badge} ${fixed ? styles.warn : ''}`}>{fixed ? 'Hệ thống' : 'Tùy chỉnh'}</span></td><td><div className={styles.actions}><button className={styles.iconAction} disabled={fixed} aria-label={`Chỉnh sửa vai trò ${role.name}`} title={fixed ? 'Vai trò hệ thống không thể chỉnh sửa' : 'Chỉnh sửa'} onClick={() => { save.reset(); setDialogRole(role); }}><EditIcon /></button><button className={`${styles.iconAction} ${styles.iconDanger}`} disabled={fixed || (counts.data?.[role.id] ?? 0) > 0 || remove.isPending} aria-label={`Xóa vai trò ${role.name}`} title={fixed ? 'Không thể xóa vai trò hệ thống' : (counts.data?.[role.id] ?? 0) > 0 ? 'Vai trò đang được người dùng sử dụng' : 'Xóa'} onClick={() => { if (!window.confirm(`Xóa vai trò “${role.name}”?`)) return; setDeleteError(''); remove.mutate(role.id, { onSuccess: () => setNotice(`Đã xóa vai trò ${role.name}.`), onError: (error) => setDeleteError(getError(error)) }); }}><DeleteIcon /></button></div></td></tr>; })}</tbody></table></div>
      <Pagination page={page} pageCount={pageCount} from={(page - 1) * pageSize + 1} to={Math.min(page * pageSize, filtered.length)} total={filtered.length} pageSize={pageSize} itemLabel="vai trò" onPageChange={setPage} />
    </>}
    {dialogRole !== undefined && <RoleDialog role={dialogRole} mutation={save} onClose={() => { setDialogRole(undefined); setNotice(dialogRole ? 'Đã cập nhật vai trò.' : 'Đã tạo vai trò.'); }} />}
  </main>;
}
