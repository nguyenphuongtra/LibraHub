import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { reservationsApi } from '../../reservations/api/reservationsApi';
import { usersApi } from '../../users/api/usersApi';
import styles from './ManagementPages.module.css';

const size = 20;
const statusNames = { Waiting: 'Đang chờ', ReadyForPickup: 'Chờ nhận sách', Borrowed: 'Đã mượn', Cancelled: 'Đã hủy', Expired: 'Hết hạn' };
const list = (data) => data?.items ?? (Array.isArray(data) ? data : []);
const date = (value) => value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';

export default function ReservationsManagementPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const reservations = useQuery({ queryKey: ['management', 'reservations', page], queryFn: ({ signal }) => reservationsApi.getAll({ page, pageSize: size }, { signal }) });
  const members = useQuery({ queryKey: ['management', 'reservation-members'], queryFn: ({ signal }) => usersApi.getAll({ pageNumber: 1, pageSize: 100 }, { signal }) });
  const memberById = useMemo(() => new Map(list(members.data).map((member) => [member.id, member])), [members.data]);
  const cancel = useMutation({ mutationFn: (id) => reservationsApi.cancel(id), onSuccess: async () => { setError(''); setNotice('Đã hủy lượt đặt trước và cập nhật hàng chờ.'); await client.invalidateQueries({ queryKey: ['management', 'reservations'] }); }, onError: (e) => setError(e.response?.data?.message || 'Không thể hủy lượt đặt trước.') });
  const rows = list(reservations.data).filter((r) => (!status || r.status === status) && (!query || `${r.bookTitle ?? ''} ${memberById.get(r.userId)?.fullName ?? ''} ${memberById.get(r.userId)?.userCode ?? ''}`.toLowerCase().includes(query.toLowerCase())));
  const canCancel = (r) => ['Waiting', 'ReadyForPickup'].includes(r.status);
  return <main className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>DỊCH VỤ BẠN ĐỌC</span><h1>Đặt trước</h1><p>Theo dõi lượt đặt sách, vị trí hàng chờ và thời hạn nhận sách.</p></div></header>
    {notice && <div className={styles.notice} role="status">{notice}</div>}{error && <div className={styles.error} role="alert">{error}</div>}
    <section className={styles.filters} aria-label="Lọc lượt đặt trước">
      <label className={`${styles.field} ${styles.search}`}>Tìm bạn đọc hoặc sách<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tên sách, tên hoặc mã bạn đọc" /></label>
      <label className={styles.field}>Trạng thái<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Tất cả trạng thái</option>{Object.entries(statusNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </section>
    {reservations.isPending ? <div className={styles.loading}>Đang tải lượt đặt trước…</div> : reservations.error ? <div className={styles.error} role="alert">Không tải được danh sách đặt trước. <button className={styles.quietButton} onClick={() => reservations.refetch()}>Thử lại</button></div> : rows.length === 0 ? <EmptyState title="Không có lượt đặt trước phù hợp" description="Thay đổi bộ lọc để xem các lượt đặt trước khác." /> : <>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Sách</th><th>Bạn đọc</th><th>Ngày đặt</th><th>Hàng chờ</th><th>Nhận sách trước</th><th>Trạng thái</th><th></th></tr></thead><tbody>{rows.map((r) => { const member = memberById.get(r.userId); return <tr key={r.id}>
        <td><span className={styles.cellTitle}>{r.bookTitle || 'Đầu sách'}</span><small>{r.copyCode ? `Bản sao ${r.copyCode}` : `Mã sách ${r.bookId}`}</small></td><td><span className={styles.cellTitle}>{member?.fullName || 'Bạn đọc'}</span><small>{member?.userCode || member?.email || r.userId}</small></td><td>{date(r.reservationDate)}</td><td>{r.queuePosition ? `#${r.queuePosition}` : '—'}</td><td>{date(r.pickupExpiresAt)}</td><td><span className={`${styles.badge} ${r.status === 'ReadyForPickup' ? styles.good : r.status === 'Waiting' ? styles.warn : ''}`}>{statusNames[r.status] || r.status || '—'}</span></td><td>{canCancel(r) && <button className={styles.dangerButton} disabled={cancel.isPending} onClick={() => { if (window.confirm('Hủy lượt đặt trước này?')) cancel.mutate(r.id); }}>Hủy lượt</button>}</td>
      </tr>; })}</tbody></table></div>
      <Pagination page={reservations.data.pageNumber ?? page} pageCount={reservations.data.totalPages ?? 0} from={reservations.data.totalCount ? (page - 1) * size + 1 : 0} to={Math.min(page * size, reservations.data.totalCount ?? 0)} total={reservations.data.totalCount ?? 0} pageSize={size} pageSizes={[20, 50]} itemLabel="lượt đặt" sizeLabel="lượt / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
    </>}
  </main>;
}
