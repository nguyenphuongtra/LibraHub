import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Footer from '../components/common/Footer';
import '../styles/library-shell.css';
import './admin-layout.css';

const titles = {
  dashboard: 'Dashboard', roles: 'Vai trò và quyền', 'audit-logs': 'Nhật ký hoạt động', policies: 'Chính sách',
  books: 'Quản lý sách', copies: 'Bản sao và kho sách', circulation: 'Lập phiếu mượn', borrowings: 'Lập phiếu mượn', returns: 'Nhận trả sách', reservations: 'Đặt trước',
  'book-copies': 'Quản lý bản sao', renewals: 'Yêu cầu gia hạn', acquisitions: 'Nhập sách', catalogs: 'Danh mục thư viện', locations: 'Vị trí kho', inventory: 'Báo cáo tồn kho', members: 'Bạn đọc', finance: 'Tài chính',
};

export default function BackOfficeLayout({ area }) {
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const role = user?.role;
  const segment = location.pathname.split('/').filter(Boolean).at(-1);
  const title = location.pathname.match(/^\/management\/books\/[^/]+$/)
    ? 'Chi tiết sách'
    : titles[segment] || (area === 'staff' ? 'Dashboard' : 'Back-office');

  return <div className="admin-shell">
    <Sidebar role={role} menuOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    <div className="admin-workspace">
      <Topbar role={role} title={title} menuOpen={menuOpen} onMenuOpen={() => setMenuOpen(true)} />
      <main className="admin-main" id="main-content"><Outlet /></main>
      <Footer backOffice />
    </div>
  </div>;
}
