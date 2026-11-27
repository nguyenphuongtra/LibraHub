import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { staffDashboardApi } from '../api/staffDashboardApi';
import './librarian-dashboard.css';

const number = new Intl.NumberFormat('vi-VN');
const cards = [
  { key: 'borrowingsToday', label: 'Lượt mượn hôm nay', icon: '↗', tone: 'blue' },
  { key: 'returnsToday', label: 'Lượt trả hôm nay', icon: '↙', tone: 'green' },
  { key: 'activeBorrowings', label: 'Sách đang được mượn', icon: '▤', tone: 'blue' },
  { key: 'overdueCopies', label: 'Sách quá hạn', icon: '◷', tone: 'red', to: '/management/circulation' },
  { key: 'pendingRenewals', label: 'Yêu cầu gia hạn chờ duyệt', icon: '↻', tone: 'amber', to: '/management/renewals' },
  { key: 'waitingReservations', label: 'Đặt trước đang chờ', icon: '☷', tone: 'amber', to: '/management/reservations' },
  { key: 'readyForPickupReservations', label: 'Sách sẵn sàng nhận', icon: '✓', tone: 'green', to: '/management/reservations' },
];

const activityLabels = {
  BorrowingCreated: 'Tạo phiếu mượn',
  CopyReturned: 'Xác nhận trả sách',
  RenewalRequested: 'Gửi yêu cầu gia hạn',
  RenewalApproved: 'Duyệt gia hạn',
  RenewalRejected: 'Từ chối gia hạn',
  ReservationCreated: 'Đặt trước sách',
};

function Metric({ item, value }) {
  const content = <><div className="librarian-metric-head"><span>{item.label}</span><span className={`librarian-metric-icon is-${item.tone}`} aria-hidden="true">{item.icon}</span></div><strong>{number.format(value || 0)}</strong>{item.to && <span className="librarian-metric-link">Xem chi tiết →</span>}</>;
  return <article className="librarian-metric">{item.to ? <Link to={item.to}>{content}</Link> : content}</article>;
}

function PendingTasks({ data }) {
  const tasks = [
    { label: 'Yêu cầu gia hạn đang chờ', value: data.pendingRenewals, action: 'Xử lý gia hạn', to: '/management/renewals' },
    { label: 'Sách chờ nhận', value: data.readyForPickupReservations, action: 'Quản lý đặt trước', to: '/management/reservations' },
    { label: 'Sách quá hạn', value: data.overdueCopies, action: 'Quản lý mượn trả', to: '/management/circulation' },
  ].filter(task => task.value > 0);

  return <section className="librarian-panel">
    <div className="librarian-section-heading"><div><h2>Việc cần xử lý</h2><p>Các mục đang cần nhân viên thư viện theo dõi</p></div></div>
    {tasks.length ? <ul className="librarian-task-list">{tasks.map(task => <li key={task.label}><div><strong>{task.label}</strong><span>{number.format(task.value)} mục</span></div><Link to={task.to}>{task.action} →</Link></li>)}</ul> : <p className="librarian-empty">Hiện không có việc nào đang chờ xử lý.</p>}
  </section>;
}

function RecentActivities({ activities = [] }) {
  return <section className="librarian-panel">
    <div className="librarian-section-heading"><div><h2>Hoạt động gần đây</h2><p>Các lượt mượn, trả, gia hạn và đặt trước mới nhất</p></div></div>
    {activities.length ? <ol className="librarian-activity-list">{activities.map((activity, index) => <li key={`${activity.activityType}-${activity.relatedId}-${activity.createdAt}-${index}`}>
      <span className="librarian-activity-dot" aria-hidden="true" />
      <div className="librarian-activity-content"><strong>{activity.description || activityLabels[activity.activityType] || activity.activityType}</strong><span>{[activity.relatedUserName, activity.relatedBookTitle].filter(Boolean).join(' · ')}</span></div>
      <time dateTime={activity.createdAt}>{new Date(activity.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</time>
    </li>)}</ol> : <p className="librarian-empty">Chưa có hoạt động để hiển thị.</p>}
  </section>;
}

function LoadingState() {
  return <div className="librarian-dashboard-loading" role="status" aria-label="Đang tải Dashboard">
    {cards.map(item => <div className="librarian-skeleton-card" key={item.key}><i /><i /><i /></div>)}
    <span>Đang tải dữ liệu vận hành…</span>
  </div>;
}

export default function LibrarianDashboardPage() {
  const { user } = useAuth();
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: ['staff', 'dashboard'],
    queryFn: ({ signal }) => staffDashboardApi.getOverview({ signal }),
    staleTime: 30_000,
    retry: 1,
  });

  useEffect(() => { document.title = 'Dashboard Thủ thư · LibraHub'; }, []);
  const today = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date());

  return <div className="librarian-dashboard">
    <header className="librarian-welcome">
      <div><span className="librarian-eyebrow">NGHIỆP VỤ THƯ VIỆN</span><h1>Xin chào, {user?.fullName || 'Thủ thư'}!</h1><p>Theo dõi hoạt động và các công việc vận hành thư viện trong ngày.</p></div>
      <div className="librarian-welcome-actions"><time>{today}</time><button type="button" onClick={() => refetch()} disabled={isFetching}>{isFetching ? 'Đang cập nhật…' : '↻ Làm mới'}</button></div>
    </header>
    {error ? <section className="librarian-error" role="alert"><strong>Không thể tải dữ liệu Dashboard</strong><p>{error.response?.status === 403 ? 'Tài khoản không có quyền xem dữ liệu này.' : error.response?.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Hãy kiểm tra kết nối và thử tải lại.'}</p><button type="button" onClick={() => refetch()} disabled={isFetching}>Thử lại</button></section>
      : isPending ? <LoadingState /> : <>
        <section aria-label="Thống kê vận hành" className="librarian-metrics-grid">{cards.map(item => <Metric key={item.key} item={item} value={data[item.key]} />)}</section>
        <div className="librarian-dashboard-columns"><PendingTasks data={data} /><RecentActivities activities={data.recentActivities} /></div>
        <p className="librarian-updated-at">Cập nhật lúc {new Date(data.generatedAt).toLocaleString('vi-VN')}</p>
      </>}
  </div>;
}
