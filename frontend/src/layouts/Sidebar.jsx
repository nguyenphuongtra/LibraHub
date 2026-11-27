import { Link } from 'react-router-dom';
import Brand from '../components/common/Brand';
import NavigationMenu from './NavigationMenu';

export default function Sidebar({ role, menuOpen, onClose }) {
  const title = role === 'Admin' ? 'TRANG QUẢN TRỊ' : 'NGHIỆP VỤ THƯ VIỆN';
  return <>
    <aside className={`admin-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Điều hướng back-office">
      <div className="admin-sidebar-brand"><Brand /><button className="admin-mobile-close" type="button" onClick={onClose} aria-label="Đóng điều hướng">×</button></div>
      <div className="admin-sidebar-caption">{title}</div>
      <NavigationMenu role={role} onNavigate={onClose} />
      <div className="admin-sidebar-bottom"><Link to="/" className="admin-public-link">← Trang chủ thư viện</Link><span>LibraHub · {role === 'Admin' ? 'Admin' : 'Staff'} Portal</span></div>
    </aside>
    {menuOpen && <button className="admin-sidebar-overlay" aria-label="Đóng menu" onClick={onClose} type="button" />}
  </>;
}
