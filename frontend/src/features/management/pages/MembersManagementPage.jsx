import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { usersApi } from '../../users/api/usersApi';
import { membershipsApi } from '../../finance/api/membershipsApi';
import styles from './ManagementPages.module.css';

const size = 20;
const arr = (data) => data?.items ?? (Array.isArray(data) ? data : []);
const statusLabel = (s) => ({ Active: 'Đang hoạt động', Inactive: 'Ngừng hoạt động', Suspended: 'Tạm khóa' }[s] || s || '—');

export default function MembersManagementPage() {
  const { user } = useAuth(); const client = useQueryClient();
  const [term, setTerm] = useState(''); const [page, setPage] = useState(1); const [membershipId, setMembershipId] = useState(''); const [selected, setSelected] = useState(null); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const params = { pageNumber: page, pageSize: size, searchTerm: term || undefined, role: 'Member' };
  const members = useQuery({ queryKey: ['management', 'members', params], queryFn: ({ signal }) => usersApi.getAll(params, { signal }) });
  const memberships = useQuery({ queryKey: ['management', 'memberships'], queryFn: ({ signal }) => membershipsApi.getAll({ page: 1, pageSize: 100 }, { signal }) });
  const assign = useMutation({ mutationFn: ({ id, membershipId: value }) => membershipsApi.assignUserMembership(id, { membershipId: value }), onSuccess: async () => { setNotice('Đã cập nhật hạng thẻ bạn đọc.'); setError(''); setSelected(null); await client.invalidateQueries({ queryKey: ['management', 'members'] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể cập nhật hạng thẻ.') });
  const items = useMemo(() => arr(members.data), [members.data]);
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>HỒ SƠ ĐỘC GIẢ</span><h1>Bạn đọc</h1><p>Tra cứu hồ sơ thành viên và quản lý hạng thẻ thư viện.</p></div></header>
    {user?.role === 'Librarian' && <div className={styles.notice}>Danh sách được giới hạn theo vai trò Member trong giao diện. API hiện tại chưa cưỡng chế phạm vi hồ sơ Member ở hệ thống.</div>}
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <section className={styles.filters}><label className={`${styles.field} ${styles.search}`}>Tìm bạn đọc<input type="search" value={term} onChange={(e) => { setTerm(e.target.value); setPage(1); }} placeholder="Họ tên, email hoặc mã thành viên" /></label><span className={styles.badge}>Chỉ hiển thị tài khoản Member</span></section>
    {members.isPending ? <div className={styles.loading}>Đang tải hồ sơ bạn đọc…</div> : members.error ? <div className={styles.error}>Không tải được danh sách bạn đọc. <button className={styles.quietButton} onClick={() => members.refetch()}>Thử lại</button></div> : items.length === 0 ? <EmptyState title="Không tìm thấy bạn đọc" description="Kiểm tra lại tên, email hoặc mã thành viên." /> : <>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Thành viên</th><th>Liên hệ</th><th>Hạng thẻ</th><th>Trạng thái</th><th>Tham gia</th><th></th></tr></thead><tbody>{items.map((m) => <tr key={m.id}><td><span className={styles.cellTitle}>{m.fullName}</span><small>{m.userCode}</small></td><td>{m.email}<small>{m.phoneNumber || 'Chưa có số điện thoại'}</small></td><td>{memberships.data && (arr(memberships.data).find((x) => x.id === m.membershipId)?.name || 'Chưa gán')}</td><td><span className={`${styles.badge} ${m.status === 'Active' ? styles.good : styles.warn}`}>{statusLabel(m.status)}</span></td><td>{m.createdAt ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(m.createdAt)) : '—'}</td><td><button className={styles.quietButton} onClick={() => { setSelected(m); setMembershipId(m.membershipId || ''); }}>Gán hạng thẻ</button></td></tr>)}</tbody></table></div>
      <Pagination page={members.data.pageNumber ?? page} pageCount={members.data.totalPages ?? 0} from={members.data.totalCount ? (page - 1) * size + 1 : 0} to={Math.min(page * size, members.data.totalCount ?? 0)} total={members.data.totalCount ?? 0} pageSize={size} pageSizes={[20, 50]} itemLabel="bạn đọc" sizeLabel="bạn đọc / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
    </>}
    {selected && <div className={styles.modalBackdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="member-title"><h2 id="member-title">Hạng thẻ · {selected.fullName}</h2><p style={{ color: '#718096', fontSize: 12 }}>{selected.userCode} · {selected.email}</p><form onSubmit={(e) => { e.preventDefault(); if (membershipId) assign.mutate({ id: selected.id, membershipId }); }}><label className={styles.field}>Hạng thẻ<select required value={membershipId} onChange={(e) => setMembershipId(e.target.value)}><option value="">Chọn hạng thẻ</option>{arr(memberships.data).filter((x) => x.status).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><div className={styles.formActions}><button type="button" className={styles.quietButton} onClick={() => setSelected(null)}>Hủy</button><button className={styles.button} disabled={assign.isPending || !membershipId}>{assign.isPending ? 'Đang lưu…' : 'Cập nhật hạng thẻ'}</button></div></form></section></div>}
  </main>;
}
