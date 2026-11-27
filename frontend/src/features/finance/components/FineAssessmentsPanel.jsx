import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmptyState from '../../../components/common/EmptyState';
import ApiError from '../../../components/feedback/ApiError';
import Pagination from '../../../components/common/Pagination';
import { fineAssessmentsApi } from '../api/fineAssessmentsApi';
import { membershipsApi } from '../api/membershipsApi';
import styles from './FineAssessmentsPanel.module.css';

const PAGE_SIZE = 20;
const TYPE_LABELS = { Overdue: 'Quá hạn', Damaged: 'Hư hỏng', Lost: 'Thất lạc' };
const list = (data) => data?.items ?? [];
const date = (value) => value ? new Date(String(value).slice(0, 10) + 'T12:00:00').toLocaleDateString('vi-VN') : '—';
const message = (error) => error?.response?.data?.message || 'Không thể xử lý khoản đánh giá phí.';

function ResolveDialog({ item, memberships, onClose, onResolve, pending }) {
  const [membershipId, setMembershipId] = useState(item.membershipId || '');
  const requiresMembership = !item.membershipId;
  const options = memberships.filter((membership) => membership.status);
  return (
    <div className={styles.backdrop} onMouseDown={(event) => {
      if (event.target === event.currentTarget && !pending) onClose();
    }}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="resolve-assessment-title">
        <button type="button" className={styles.close} onClick={onClose} disabled={pending} aria-label="Đóng">×</button>
        <span className={styles.eyebrow}>ĐÁNH GIÁ PHÍ SAU KHI TRẢ SÁCH</span>
        <h2 id="resolve-assessment-title">Áp dụng chính sách phạt</h2>
        <p className={styles.description}>Backend sẽ tra cứu chính sách có hiệu lực tại ngày trả ban đầu và tự tính số tiền. Không nhập số tiền thủ công ở bước này.</p>
        <div className={styles.facts}>
          <div><span>Loại phí</span><strong>{TYPE_LABELS[item.fineType] || item.fineType}</strong></div>
          <div><span>Ngày trả ban đầu</span><strong>{date(item.assessmentDate)}</strong></div>
          <div><span>Số ngày quá hạn</span><strong>{item.overdueDays ?? 0}</strong></div>
          <div><span>Membership đã lưu</span><strong>{item.membershipId ? String(item.membershipId).slice(0, 8).toUpperCase() : 'Chưa có'}</strong></div>
        </div>
        {requiresMembership ? (
          <label className={styles.field}>Membership cho dữ liệu trả sách cũ
            <select required value={membershipId} onChange={(event) => setMembershipId(event.target.value)}>
              <option value="">Chọn hạng thẻ</option>
              {options.map((membership) => <option key={membership.id} value={membership.id}>{membership.name}</option>)}
            </select>
          </label>
        ) : <p className={styles.savedMembership}>Sử dụng Membership được ghi nhận tại thời điểm trả. Không thay thế bằng hạng thẻ hiện tại.</p>}
        {item.reason && <p className={styles.reason}>{item.reason}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onClose} disabled={pending}>Đóng</button>
          <button type="button" className={styles.primary} disabled={pending || (requiresMembership && !membershipId)}
            onClick={() => onResolve(item, membershipId || undefined)}>{pending ? 'Đang áp dụng…' : 'Áp dụng chính sách'}</button>
        </div>
      </section>
    </div>
  );
}

export default function FineAssessmentsPanel() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const assessments = useQuery({
    queryKey: ['management', 'fine-assessments', 'pending', page],
    queryFn: ({ signal }) => fineAssessmentsApi.getAll({ status: 'Pending', page, pageSize: PAGE_SIZE }, { signal }),
  });
  const membershipsQuery = useQuery({
    queryKey: ['management', 'fine-assessment-memberships'],
    queryFn: ({ signal }) => membershipsApi.getAll({ page: 1, pageSize: 100 }, { signal }),
    enabled: Boolean(selected),
  });
  const resolve = useMutation({
    mutationFn: ({ id, membershipId }) => fineAssessmentsApi.resolve(id, membershipId),
    onSuccess: async () => {
      setSelected(null);
      setError('');
      setNotice('Đã áp dụng chính sách. Khoản phí được tạo hoặc ghi nhận không phát sinh phí.');
      await Promise.all([
        client.invalidateQueries({ queryKey: ['management', 'fine-assessments'] }),
        client.invalidateQueries({ queryKey: ['management', 'fines'] }),
        client.invalidateQueries({ queryKey: ['management', 'payments'] }),
        client.invalidateQueries({ queryKey: ['borrowings'] }),
      ]);
    },
    onError: (failure) => setError(message(failure)),
  });
  const items = list(assessments.data);
  const memberships = list(membershipsQuery.data);

  return (
    <section className={styles.panel} aria-labelledby="assessment-list-title">
      <header className={styles.header}>
        <div><span className={styles.eyebrow}>CẦN THỦ THƯ XỬ LÝ</span><h2 id="assessment-list-title">Đánh giá phí chờ xử lý</h2>
          <p>Phát sinh khi nhận trả sách nhưng không có chính sách hiệu lực tại ngày trả.</p></div>
        <span className={styles.count}>{assessments.data?.totalCount ?? '—'} khoản</span>
      </header>
      {notice && <div className={styles.notice} role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Đóng">×</button></div>}
      {error && <div className={styles.error} role="alert">{error}</div>}
      {membershipsQuery.error && <ApiError error={membershipsQuery.error} onRetry={() => membershipsQuery.refetch()} />}
      {assessments.isPending ? <div className={styles.loading} role="status">Đang tải danh sách đánh giá phí…</div>
        : assessments.error ? <ApiError error={assessments.error} onRetry={() => assessments.refetch()} />
          : items.length === 0 ? <EmptyState title="Không có đánh giá phí chờ xử lý" description="Các lượt trả sách thiếu chính sách hiệu lực sẽ được liệt kê tại đây." />
            : <>
              <div className={styles.tableWrap}><table className={styles.table}>
                <thead><tr><th>Mã đánh giá</th><th>Chi tiết mượn</th><th>Loại phí</th><th>Ngày trả</th><th>Số ngày quá hạn</th><th>Membership lưu lịch sử</th><th></th></tr></thead>
                <tbody>{items.map((item) => <tr key={item.id}>
                  <td><strong>{String(item.id).slice(0, 8).toUpperCase()}</strong><small>{item.status}</small></td>
                  <td><span className={styles.mono}>{String(item.borrowingDetailId).slice(0, 8).toUpperCase()}</span></td>
                  <td>{TYPE_LABELS[item.fineType] || item.fineType}</td>
                  <td>{date(item.assessmentDate)}</td><td>{item.overdueDays ?? 0}</td>
                  <td>{item.membershipId ? <span className={styles.mono}>{String(item.membershipId).slice(0, 8).toUpperCase()}</span> : <span className={styles.missing}>Cần chọn khi xử lý</span>}</td>
                  <td><button type="button" className={styles.primary} onClick={() => { setError(''); setSelected(item); }}>Xử lý</button></td>
                </tr>)}</tbody>
              </table></div>
              <Pagination page={assessments.data.pageNumber ?? page} pageCount={assessments.data.totalPages ?? 0}
                from={(page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, assessments.data.totalCount ?? 0)}
                total={assessments.data.totalCount ?? 0} pageSize={PAGE_SIZE} pageSizes={[20, 50]}
                itemLabel="đánh giá phí" sizeLabel="mục / trang" onPageChange={setPage} onPageSizeChange={() => setPage(1)} />
            </>}
      {selected && <ResolveDialog item={selected} memberships={memberships} pending={resolve.isPending}
        onClose={() => setSelected(null)} onResolve={(item, membershipId) => resolve.mutate({ id: item.id, membershipId })} />}
    </section>
  );
}
