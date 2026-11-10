import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import Brand from '../components/common/Brand';
import '../styles/library-shell.css';
import './admin-layout.css';

const sections = [
  { label: 'TỔNG QUAN', items: [{ to: '/admin/dashboard', label: 'Dashboard', symbol: '▦' }] },
  { label: 'QUẢN LÝ THƯ VIỆN', items: [
    { label: 'Quản lý sách', symbol: '▤' },
    { label: 'Bản sao và kho sách', symbol: '▥' },
    { label: 'Mượn và trả', symbol: '⇄' },
    { label: 'Đặt trước', symbol: '◷' },
    { label: 'Bạn đọc', symbol: '♙' },
    { label: 'Tiền phạt', symbol: '◇' },
  ] },
  { label: 'HỆ THỐNG', items: [
    { label: 'Báo cáo', symbol: '▥' },
    { label: 'Nhật ký hoạt động', symbol: '☷' },
  ] },
];

export default function AdminLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();

  if (!isAuthenticated) {
    // Route protection is also applied server-side to every admin API.
    return <div className="admin-access"><h1>Yêu cầu đăng nhập</h1><p>Đăng nhập bằng tài khoản quản trị viên để truy cập Dashboard.</p><Link to="/login" state={{ from: '/admin/dashboard' }}>Đến trang đăng nhập</Link></div>;
  }
  if (user?.role !== 'Admin') {
    return <div className="admin-access"><h1>Không có quyền truy cập</h1><p>Trang này chỉ dành cho vai trò Admin.</p><Link to="/">Trở về trang chủ</Link></div>;
  }

  async function signOut() {
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Không thể đăng xuất. Vui lòng thử lại.');
    }
  }

  return <div className="admin-shell">
    <aside className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Điều hướng quản trị">
      <div className="admin-sidebar-brand"><Brand /><button className="admin-mobile-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Đóng điều hướng">×</button></div>
      <div className="admin-sidebar-caption">TRANG QUẢN TRỊ</div>
      <nav aria-label="Chức năng quản trị">
        {sections.map(section => <div className="admin-nav-section" key={section.label}>
          <div className="admin-nav-heading">{section.label}</div>
          {section.items.map(item => item.to
            ? <NavLink key={item.label} className={({ isActive }) => `admin-nav-link ${isActive ? 'is-active' : ''}`} to={item.to} onClick={() => setMenuOpen(false)}><span aria-hidden="true">{item.symbol}</span>{item.label}</NavLink>
            : <span key={item.label} className="admin-nav-link is-disabled" title="Tính năng chưa được triển khai" aria-disabled="true"><span aria-hidden="true">{item.symbol}</span>{item.label}<small>Sắp có</small></span>)}
        </div>)}
      </nav>
      <div className="admin-sidebar-bottom"><Link to="/" className="admin-public-link">← Trang chủ thư viện</Link><span>LibraHub · Admin Portal</span></div>
    </aside>
    {menuOpen && <button className="admin-sidebar-overlay" aria-label="Đóng menu" onClick={() => setMenuOpen(false)} type="button" />}
    <div className="admin-workspace">
      <header className="admin-topbar">
        <button className="admin-hamburger" type="button" aria-label="Mở điều hướng" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>☰</button>
        <div className="admin-topbar-title">Quản trị hệ thống <span>/</span> <strong>Dashboard</strong></div>
        <div className="admin-topbar-right"><span className="admin-role-tag">Quản trị viên</span><div className="admin-user-circle" aria-hidden="true">{(user?.fullName || user?.email || 'A').slice(0, 1).toUpperCase()}</div><span className="admin-user-name">{user?.fullName || user?.email}</span><button className="admin-logout" onClick={signOut} type="button">Đăng xuất</button></div>
      </header>
      {logoutError && <p role="alert" className="admin-top-error">{logoutError}</p>}
      <main className="admin-main" id="main-content"><Outlet /></main>
    </div>
  </div>;
}
