import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { DeleteIcon, EditIcon } from '../../../components/ui/icons';
import { usersApi } from '../api/usersApi';
import { rolesApi } from '../api/rolesApi';
import styles from '../../management/pages/ManagementPages.module.css';

const pageSize = 20;
const genderOptions = [{ value: 0, label: 'Không khai báo' }, { value: 1, label: 'Nam' }, { value: 2, label: 'Nữ' }];
const errorMessage = (error) => error?.response?.data?.message || error?.response?.data?.title || 'Có lỗi xảy ra. Vui lòng thử lại.';
const statusLabel = (status) => ({ Active: 'Đang hoạt động', Inactive: 'Ngừng hoạt động', Locked: 'Đã khóa', Expired: 'Hết hạn' }[status] || status || '—');

function AccountDialog({ account, roles, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    fullName: account?.fullName || '', email: account?.email || '', password: '', roleId: account?.roleId || '',
    phoneNumber: account?.phoneNumber || '', dateOfBirth: account?.dateOfBirth || '', gender: account?.gender ?? 0, address: account?.address || '',
  });
  const [validation, setValidation] = useState({}); const [error, setError] = useState('');
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  function submit(event) {
    event.preventDefault(); const next = {};
    if (!form.fullName.trim()) next.fullName = 'Nhập họ tên.';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Nhập email hợp lệ.';
    if (!account && form.password.length < 8) next.password = 'Mật khẩu tối thiểu 8 ký tự.';
    if (!form.roleId) next.roleId = 'Chọn role cho tài khoản.';
    if (form.phoneNumber && !/^[+\d()\-\s]{6,20}$/.test(form.phoneNumber)) next.phoneNumber = 'Số điện thoại không hợp lệ.';
    setValidation(next); if (Object.keys(next).length) return;
    const profile = { email: form.email.trim(), fullName: form.fullName.trim(), phoneNumber: form.phoneNumber.trim() || null, dateOfBirth: form.dateOfBirth || null, gender: Number(form.gender), avatarUrl: account?.avatarUrl || null, address: form.address.trim() || null };
    const payload = account ? { ...profile, roleId: form.roleId } : { ...profile, password: form.password, roleId: form.roleId };
    setError(''); onSave(payload).catch((e) => setError(errorMessage(e)));
  }
  return <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="account-dialog-title"><h2 id="account-dialog-title">{account ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'}</h2>{error && <div className={styles.error} role="alert">{error}</div>}<form onSubmit={submit}><div className={styles.formGrid}>
    <label className={`${styles.field} ${styles.wide}`}>Họ và tên<input autoFocus required maxLength="100" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />{validation.fullName && <small>{validation.fullName}</small>}</label>
    <label className={styles.field}>Email<input required type="email" maxLength="100" value={form.email} onChange={(e) => set('email', e.target.value)} />{validation.email && <small>{validation.email}</small>}</label>
    {!account && <label className={styles.field}>Mật khẩu khởi tạo<input required type="password" minLength="8" maxLength="100" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} />{validation.password && <small>{validation.password}</small>}</label>}
    <label className={styles.field}>Role<select required value={form.roleId} onChange={(e) => set('roleId', e.target.value)}><option value="">Chọn role</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select>{validation.roleId && <small>{validation.roleId}</small>}</label>
    <label className={styles.field}>Số điện thoại<input maxLength="20" value={form.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} />{validation.phoneNumber && <small>{validation.phoneNumber}</small>}</label>
    <label className={styles.field}>Ngày sinh<input type="date" value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} /></label>
    <label className={styles.field}>Giới tính<select value={form.gender} onChange={(e) => set('gender', e.target.value)}>{genderOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    <label className={`${styles.field} ${styles.wide}`}>Địa chỉ<input maxLength="255" value={form.address} onChange={(e) => set('address', e.target.value)} /></label>
    </div><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={onClose}>Hủy</button><button className={styles.button} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu tài khoản'}</button></div></form></section></div>;
}

export default function AccountsManagementPage() {
  const { user } = useAuth(); const client = useQueryClient();
  const [search, setSearch] = useState(''); const [roleFilter, setRoleFilter] = useState(''); const [page, setPage] = useState(1); const [account, setAccount] = useState(undefined); const [notice, setNotice] = useState(''); const [actionError, setActionError] = useState('');
  const params = { pageNumber: page, pageSize, searchTerm: search.trim() || undefined, role: roleFilter || undefined };
  const accounts = useQuery({ queryKey: ['admin', 'accounts', params], queryFn: ({ signal }) => usersApi.getAll(params, { signal }), placeholderData: (previous) => previous });
  const roleQuery = useQuery({ queryKey: ['admin', 'roles'], queryFn: ({ signal }) => rolesApi.getAll({ signal }) }); const roles = useMemo(() => roleQuery.data ?? [], [roleQuery.data]);
  const invalidate = async () => { await Promise.all([client.invalidateQueries({ queryKey: ['admin', 'accounts'] }), client.invalidateQueries({ queryKey: ['admin', 'role-user-counts'] })]); };
  const saveAccount = useMutation({ mutationFn: async ({ id, payload }) => {
    if (!id) return usersApi.create(payload);
    const { roleId, ...profile } = payload;
    const updated = await usersApi.update(id, profile);
    if (roleId !== account?.roleId) await rolesApi.assignUserRole(id, { roleId });
    return updated;
  }, onSuccess: async (_, variables) => { await invalidate(); setAccount(undefined); setActionError(''); setNotice(variables.id ? 'Đã cập nhật tài khoản và role.' : 'Đã tạo tài khoản.'); } });
  const deleteAccount = useMutation({ mutationFn: (id) => usersApi.remove(id), onSuccess: async () => { await invalidate(); setActionError(''); setNotice('Đã xóa tài khoản.'); }, onError: (e) => setActionError(errorMessage(e)) });
  const rows = accounts.data?.items ?? [];
  const roleMap = useMemo(() => new Map(roles.map((role) => [role.id, role.name])), [roles]);
  async function submit(payload) { await saveAccount.mutateAsync({ id: account?.id, payload }); }
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>QUẢN TRỊ HỆ THỐNG</span><h1>Quản lý tài khoản</h1><p>Tạo tài khoản, cập nhật hồ sơ, gán role và quản lý quyền truy cập.</p></div><button type="button" className={styles.button} onClick={() => { saveAccount.reset(); setAccount(null); }}>＋ Thêm tài khoản</button></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{actionError && <div className={styles.error} role="alert">{actionError}<button type="button" className={styles.quietButton} onClick={() => setActionError('')}>Đóng</button></div>}
    <section className={styles.filters}><label className={`${styles.field} ${styles.search}`}>Tìm tài khoản<input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Họ tên hoặc email" /></label><label className={styles.field}>Role<select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}><option value="">Tất cả role</option>{roles.map((role) => <option key={role.id} value={role.name}>{role.name}</option>)}</select></label></section>
    {accounts.error || roleQuery.error ? <ApiError error={accounts.error || roleQuery.error} onRetry={() => { accounts.refetch(); roleQuery.refetch(); }} /> : accounts.isPending || roleQuery.isPending ? <div className={styles.loading} aria-busy="true">Đang tải tài khoản…</div> : rows.length === 0 ? <EmptyState title="Không có tài khoản phù hợp" description="Điều chỉnh bộ lọc hoặc thêm tài khoản mới." action={<button className={styles.button} onClick={() => setAccount(null)}>＋ Thêm tài khoản</button>} /> : <>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Tài khoản</th><th>Mã người dùng</th><th>Role</th><th>Liên hệ</th><th>Trạng thái</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><span className={styles.cellTitle}>{row.fullName}</span><small>{row.email}</small></td><td>{row.userCode}</td><td><span className={styles.badge}>{roleMap.get(row.roleId) || row.roleName || '—'}</span></td><td>{row.phoneNumber || '—'}</td><td><span className={`${styles.badge} ${row.status === 'Active' ? styles.good : styles.warn}`}>{statusLabel(row.status)}</span></td><td>{row.createdAt ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(row.createdAt)) : '—'}</td><td><div className={styles.actions}><button type="button" className={styles.iconAction} aria-label={`Chỉnh sửa ${row.fullName}`} title="Chỉnh sửa hồ sơ và role" onClick={() => { saveAccount.reset(); setAccount(row); }}><EditIcon /></button><button type="button" className={styles.iconAction} aria-label={`Gán role cho ${row.fullName}`} title="Gán role" onClick={() => { saveAccount.reset(); setAccount(row); }}><span aria-hidden="true">⚿</span></button><button type="button" className={`${styles.iconAction} ${styles.iconDanger}`} aria-label={`Xóa tài khoản ${row.fullName}`} title={row.id === user?.id ? 'Không thể tự xóa tài khoản đang đăng nhập' : 'Xóa tài khoản'} disabled={row.id === user?.id || deleteAccount.isPending} onClick={() => { if (window.confirm(`Xóa vĩnh viễn tài khoản ${row.fullName} (${row.email})? Nếu tài khoản đang được tham chiếu bởi dữ liệu lịch sử, máy chủ có thể từ chối thao tác.`)) deleteAccount.mutate(row.id); }}><DeleteIcon /></button></div></td></tr>)}</tbody></table></div>
      <Pagination page={accounts.data.pageNumber ?? page} pageCount={accounts.data.totalPages ?? 0} from={(page - 1) * pageSize + 1} to={Math.min(page * pageSize, accounts.data.totalCount ?? 0)} total={accounts.data.totalCount ?? 0} pageSize={pageSize} pageSizes={[20, 50]} itemLabel="tài khoản" sizeLabel="tài khoản / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
    </>}
    {account !== undefined && <AccountDialog account={account} roles={roles} onClose={() => setAccount(undefined)} onSave={submit} saving={saveAccount.isPending} />}
  </main>;
}
