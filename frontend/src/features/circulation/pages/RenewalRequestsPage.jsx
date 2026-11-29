import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import Pagination from '../../../components/common/Pagination';
import { renewalsApi } from '../api/renewalsApi';
import RenewalReviewDialog from '../components/RenewalReviewDialog';
import styles from './RenewalRequestsPage.module.css';

const PAGE_SIZE = 20;
const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Pending', label: 'Chờ duyệt' },
  { id: 'Approved', label: 'Đã duyệt' },
  { id: 'Rejected', label: 'Đã từ chối' },
];
const STATUS_LABELS = { Pending: 'Đang chờ duyệt', Approved: 'Đã duyệt', Rejected: 'Đã từ chối' };
const date = (value) => value ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN') : '—';

export default function RenewalRequestsPage() {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const requests = useQuery({
    queryKey: ['renewalRequests', 'staff', status, page],
    queryFn: ({ signal }) => renewalsApi.getAll({ status: status === 'all' ? undefined : status, page, pageSize: PAGE_SIZE }, { signal }),
  });
  const items = requests.data?.items ?? [];
  const total = requests.data?.totalCount ?? 0;
  const pageCount = requests.data?.totalPages ?? 0;

  function selectStatus(nextStatus) {
    setStatus(nextStatus);
    setPage(1);
    setSuccessMessage('');
  }

  function handleReviewSuccess(result) {
    setReviewTarget(null);
    setSuccessMessage(result.status === 'Approved' ? 'Yêu cầu gia hạn đã được duyệt.' : 'Yêu cầu gia hạn đã bị từ chối.');
    requests.refetch();
  }

  return <div className={styles.page}>
    <header className={styles.pageHead}>
      <div><p className={styles.eyebrow}>NGHIỆP VỤ THƯ VIỆN · LƯU THÔNG</p><h1>Yêu cầu gia hạn</h1><p>Xem xét đề xuất của độc giả. Hạn trả và số lần gia hạn chỉ được cập nhật bởi hệ thống sau khi duyệt.</p></div>
      <div className={styles.summaryCard}><span>Đang hiển thị</span><strong>{requests.isPending ? '—' : total}</strong><small>yêu cầu</small></div>
    </header>

    {successMessage && <div className={styles.success} role="status">{successMessage}<button type="button" onClick={() => setSuccessMessage('')} aria-label="Đóng thông báo">×</button></div>}
    <section className={styles.panel} aria-labelledby="renewal-requests-heading">
      <div className={styles.panelHeading}><div><p className={styles.eyebrow}>HÀNG ĐỢI XỬ LÝ</p><h2 id="renewal-requests-heading">Danh sách yêu cầu</h2></div><span className={styles.total}>{requests.isPending ? 'Đang tải…' : `${total} kết quả`}</span></div>
      <div className={styles.tabs} role="tablist" aria-label="Lọc trạng thái yêu cầu gia hạn">
        {TABS.map((tab) => <button key={tab.id} id={`renewal-tab-${tab.id}`} type="button" role="tab" aria-selected={status === tab.id} aria-controls="renewal-request-list" className={status === tab.id ? styles.tabActive : styles.tab} onClick={() => selectStatus(tab.id)}>{tab.label}</button>)}
      </div>
      {requests.error && <ApiError error={requests.error} onRetry={() => requests.refetch()} />}
      {requests.isPending && <div className={styles.skeletonList} role="status" aria-label="Đang tải yêu cầu gia hạn">{[0, 1, 2].map((key) => <div className={styles.skeletonCard} key={key}><i /><i /><i /></div>)}</div>}
      {!requests.isPending && !requests.error && items.length === 0 && <div className={styles.empty} role="status"><span aria-hidden="true">↻</span><h3>Không có yêu cầu trong mục này</h3><p>Các yêu cầu mới sẽ xuất hiện tại đây khi thành viên gửi.</p></div>}
      {!requests.isPending && !requests.error && items.length > 0 && <div id="renewal-request-list" role="tabpanel" aria-labelledby={`renewal-tab-${status}`} className={styles.requestList}>
        {items.map((request) => <article className={styles.requestCard} key={request.id}>
          <div className={styles.requestHeader}>
            <div><p className={styles.requestId}>MÃ YÊU CẦU · {String(request.id).toUpperCase()}</p><h3>{request.bookTitle || 'Sách chưa xác định'}</h3><p className={styles.requestCopy}>{request.copyCode ? `Bản sao ${request.copyCode}` : 'Mã bản sao chưa có'}</p></div>
            <span className={`${styles.statusBadge} ${request.status === 'Approved' ? styles.approved : request.status === 'Rejected' ? styles.rejected : styles.pending}`}>{STATUS_LABELS[request.status] || request.status}</span>
          </div>
          <div className={styles.memberLine}><span className={styles.avatar} aria-hidden="true">{(request.borrowerName || 'Đ').slice(0, 1).toUpperCase()}</span><div><small>Độc giả</small><strong>{request.borrowerName || 'Không xác định'}</strong></div></div>
          <dl className={styles.facts}><div><dt>Hạn ban đầu</dt><dd>{date(request.originalDueDate)}</dd></div><div><dt>Hạn mong muốn</dt><dd>{date(request.requestedDueDate)}</dd></div><div><dt>Phí gia hạn</dt><dd>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(request.renewalFeeAmount ?? 0)}</dd></div><div><dt>Ngày gửi</dt><dd>{date(request.requestedAt)}</dd></div></dl>
          <p className={styles.reason}><strong>Lý do gia hạn</strong>{request.reason}</p>
          {request.status === 'Rejected' && request.rejectionReason && <p className={styles.rejection}><strong>Lý do từ chối</strong>{request.rejectionReason}</p>}
          {request.status === 'Pending' && <div className={styles.actions}><button type="button" className={styles.rejectButton} onClick={() => { setSuccessMessage(''); setReviewTarget({ request, decision: 'Rejected' }); }}>Từ chối</button><button type="button" className={styles.approveButton} onClick={() => { setSuccessMessage(''); setReviewTarget({ request, decision: 'Approved' }); }}>Duyệt yêu cầu</button></div>}
        </article>)}
      </div>}
      {!requests.isPending && !requests.error && <Pagination page={page} pageCount={pageCount} from={total ? (page - 1) * PAGE_SIZE + 1 : 0} to={Math.min(page * PAGE_SIZE, total)} total={total} pageSize={PAGE_SIZE} itemLabel="yêu cầu" onPageChange={setPage} />}
    </section>
    {reviewTarget && <RenewalReviewDialog request={reviewTarget.request} decision={reviewTarget.decision} onClose={() => setReviewTarget(null)} onSuccess={handleReviewSuccess} />}
  </div>;
}
