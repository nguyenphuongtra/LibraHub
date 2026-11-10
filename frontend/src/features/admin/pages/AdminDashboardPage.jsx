import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { adminDashboardApi } from '../api/adminDashboardApi';
import './admin-dashboard.css';

const number = new Intl.NumberFormat('vi-VN');
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const monthNames = Array.from({ length: 12 }, (_, index) => `T${index + 1}`);

function MetricCard({ title, value, caption, icon, color }) {
  return <article className="admin-metric-card">
    <div className="admin-metric-top"><span>{title}</span><span className={`admin-metric-icon tone-${color}`} aria-hidden="true">{icon}</span></div>
    <strong>{value}</strong>
    <small>{caption}</small>
  </article>;
}

function SectionHeading({ title, description, children }) {
  return <div className="admin-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{children}</div>;
}

function MonthlyChart({ rows, mode }) {
  const key = mode === 'revenue' ? 'revenue' : mode === 'members' ? 'newMembers' : 'borrowings';
  const maximum = Math.max(1, ...rows.map(row => Number(row[key]) || 0));
  return <div className="admin-monthly-chart" role="img" aria-label={`Biểu đồ ${mode === 'revenue' ? 'doanh thu' : mode === 'members' ? 'thành viên mới' : 'lượt mượn'} theo 12 tháng`}>
    <div className="admin-chart-axis" aria-hidden="true">{[100,75,50,25,0].map(tick => <span key={tick}>{mode === 'revenue' ? number.format(Math.round(maximum * tick / 100 / 1000000)) + 'tr' : number.format(Math.round(maximum * tick / 100))}</span>)}</div>
    <div className="admin-chart-plot"><div className="admin-chart-grid" aria-hidden="true">{[0,1,2,3,4].map(tick => <i key={tick} />)}</div><div className="admin-chart-bars">{rows.map((row, index) => <div className="admin-chart-month" key={row.month}><div className="admin-chart-bar-track"><div className="admin-chart-bar" style={{ height: `${Math.max(0, Number(row[key]) / maximum * 100)}%` }} title={`Tháng ${row.month}: ${mode === 'revenue' ? currency.format(row[key]) : number.format(row[key])}`} /></div><small>{monthNames[index]}</small></div>)}</div></div>
  </div>;
}

function DashboardContent({ data, mode, setMode }) {
  const { metrics, monthly = [], overdueItems = [], recentBorrowings = [], popularBooks = [] } = data;
  const top = Math.max(1, ...popularBooks.map(book => book.borrowCount));
  const cards = [
    { title: 'Tổng đầu sách', value: number.format(metrics.totalBooks), caption: 'Đầu sách đang quản lý', icon: '▤', color: 'blue' },
    { title: 'Tổng bản sao', value: number.format(metrics.totalCopies), caption: `${number.format(metrics.availableCopies)} bản sẵn có`, icon: '▥', color: 'purple' },
    { title: 'Thành viên', value: number.format(metrics.totalMembers), caption: 'Tài khoản bạn đọc', icon: '♙', color: 'green' },
    { title: 'Đang cho mượn', value: number.format(metrics.activeLoans), caption: 'Bản sao chưa hoàn trả', icon: '↗', color: 'orange' },
    { title: 'Sách quá hạn', value: number.format(metrics.overdueCopies), caption: 'Bản sao cần xử lý', icon: '◷', color: 'red' },
    { title: 'Đặt trước chờ xử lý', value: number.format(metrics.pendingReservations), caption: 'Yêu cầu đang chờ', icon: '☷', color: 'blue' },
    { title: 'Tổng tiền thu', value: currency.format(metrics.totalRevenue), caption: 'Thanh toán hoàn tất · từ trước đến nay', icon: '₫', color: 'green' },
    { title: 'Công nợ tiền phạt', value: currency.format(metrics.outstandingFines), caption: 'Số dư chưa thanh toán', icon: '◇', color: 'red' },
  ];
  return <>
    <section aria-label="Chỉ số tổng quan"><div className="admin-dashboard-section-title"><h2>Chỉ số tổng quan</h2><span>Dữ liệu toàn hệ thống</span></div><div className="admin-metrics-grid">{cards.map(item => <MetricCard key={item.title} {...item} />)}</div></section>
    <div className="admin-dashboard-two-col">
      <section className="admin-panel admin-chart-panel">
        <SectionHeading title="Phân tích hoạt động" description="Thống kê theo tháng trong năm đã chọn">
          <label className="admin-chart-select-label">Chỉ số <select value={mode} onChange={e => setMode(e.target.value)} aria-label="Chọn chỉ số biểu đồ"><option value="borrowings">Lượt mượn</option><option value="members">Thành viên mới</option><option value="revenue">Doanh thu</option></select></label>
        </SectionHeading>
        <MonthlyChart rows={monthly} mode={mode} />
      </section>
      <section className="admin-panel">
        <SectionHeading title="Sách được mượn nhiều" description="Top 5 đầu sách theo lượt mượn" />
        {popularBooks.length ? <ol className="admin-popular-list">{popularBooks.map((book, index) => <li key={book.title}><span className="admin-rank">{String(index + 1).padStart(2, '0')}</span><div><strong title={book.title}>{book.title}</strong><div className="admin-popular-track"><i style={{ width: `${book.borrowCount / top * 100}%` }} /></div></div><b>{number.format(book.borrowCount)}</b></li>)}</ol> : <p className="admin-empty">Chưa có dữ liệu mượn sách.</p>}
      </section>
    </div>
    <div className="admin-dashboard-two-col">
      <section className="admin-panel">
        <SectionHeading title="Sách đang quá hạn" description="5 bản sao trễ hạn cần ưu tiên xử lý" />
        {overdueItems.length ? <div className="admin-table-scroll"><table className="admin-dashboard-table"><thead><tr><th>Đầu sách / Bạn đọc</th><th>Hạn trả</th><th>Trễ</th></tr></thead><tbody>{overdueItems.map(item => <tr key={item.id}><td><strong>{item.bookTitle}</strong><small>{item.borrower}</small></td><td>{item.dueDate}</td><td><span className="admin-danger-tag">{item.daysOverdue} ngày</span></td></tr>)}</tbody></table></div> : <p className="admin-empty">Không có bản sách nào đang quá hạn.</p>}
      </section>
      <section className="admin-panel">
        <SectionHeading title="Giao dịch mượn gần đây" description="6 phiếu mượn được tạo mới nhất" />
        {recentBorrowings.length ? <div className="admin-table-scroll"><table className="admin-dashboard-table"><thead><tr><th>Bạn đọc / Đầu sách</th><th>Ngày mượn</th><th>Trạng thái</th></tr></thead><tbody>{recentBorrowings.map(item => <tr key={item.id}><td><strong>{item.borrower}</strong><small>{item.bookTitle}</small></td><td>{new Date(item.borrowDate).toLocaleDateString('vi-VN')}</td><td><span className="admin-status-tag">{item.status}</span></td></tr>)}</tbody></table></div> : <p className="admin-empty">Chưa phát sinh phiếu mượn.</p>}
      </section>
    </div>
  </>;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [mode, setMode] = useState('borrowings');
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'dashboard', year],
    queryFn: ({ signal }) => adminDashboardApi.getOverview(year, { signal }),
    staleTime: 60_000,
    retry: 1,
  });
  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 7 }, (_, index) => current - index).filter(value => value >= 2020);
  }, []);
  useEffect(() => { document.title = 'Dashboard Admin · LibraHub'; }, []);
  return <div className="admin-dashboard">
    <div className="admin-dashboard-intro">
      <div><div className="admin-dashboard-breadcrumb">QUẢN TRỊ <span>/</span> TỔNG QUAN</div><h1>Dashboard</h1><p>Xin chào, {user?.fullName || 'Quản trị viên'}! Theo dõi hoạt động và hiệu quả vận hành thư viện.</p></div>
      <div className="admin-dashboard-actions"><label htmlFor="admin-dashboard-year">Năm <select id="admin-dashboard-year" value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(value => <option key={value} value={value}>{value}</option>)}</select></label><button type="button" onClick={() => refetch()} disabled={isFetching}>{isFetching ? 'Đang tải…' : '↻ Làm mới'}</button></div>
    </div>
    {error ? <div className="admin-dashboard-error" role="alert"><strong>Không thể tải dữ liệu Dashboard</strong><p>{error.response?.status === 403 ? 'Tài khoản không có quyền xem thống kê.' : error.response?.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : 'Hãy kiểm tra kết nối backend và thử lại.'}</p><button type="button" onClick={() => refetch()}>Thử lại</button></div>
      : isPending ? <div className="admin-dashboard-loading" role="status">Đang tải dữ liệu tổng quan của thư viện…</div>
        : <DashboardContent data={data} mode={mode} setMode={setMode} />}
    {!isPending && !error && <p className="admin-updated-at">Cập nhật: {new Date(data.generatedAt).toLocaleString('vi-VN')} · Dữ liệu lấy trực tiếp từ máy chủ</p>}
  </div>;
}
