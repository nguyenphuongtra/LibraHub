import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useUnreadNotificationCount } from '../../features/notifications/hooks/useNotifications';
import Brand from './Brand';
import AvatarMenu from './AvatarMenu';
const items = [
  { to: '/books', label: 'Danh mục' },
  { to: '/borrowings', label: 'Sách đang mượn' },
  { to: '/reservations', label: 'Đặt trước' },
  { to: '/fines', label: 'Tiền phạt' },
  { to: '/notifications', label: 'Thông báo' },
];
export default function Header({ onLogout }) {
  const { isAuthenticated } = useAuth();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  return <header className="lh-header">
    <div className="lh-header-inner">
      <Brand />
      <button type="button" className="lh-menu-toggle" aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'} aria-controls="lh-primary-nav" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(o=>!o)}>{mobileOpen ? '✕' : '☰'}</button>
      <nav id="lh-primary-nav" aria-label="Điều hướng bạn đọc" className={mobileOpen ? 'lh-nav is-open' : 'lh-nav'}>
        {items.map(item=><NavLink key={item.to} to={item.to} onClick={()=>setMobileOpen(false)} className={({isActive})=>isActive?'lh-nav-link is-active':'lh-nav-link'}>
          {item.label}
          {item.to === '/notifications' && isAuthenticated && unreadCount > 0 && (
            <span className="lh-nav-badge" aria-label={`${unreadCount} thông báo chưa đọc`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>)}
        {!isAuthenticated && <div className="lh-mobile-auth"><Link to="/login" onClick={()=>setMobileOpen(false)}>Đăng nhập</Link><Link to="/register" onClick={()=>setMobileOpen(false)}>Đăng ký</Link></div>}
      </nav>
      <div className="lh-header-actions">{isAuthenticated ? <AvatarMenu onLogout={onLogout} /> : <><Link className="lh-login-link" to="/login">Đăng nhập</Link><Link className="lh-register-link" to="/register">Đăng ký</Link></>}</div>
    </div>
  </header>;
}
