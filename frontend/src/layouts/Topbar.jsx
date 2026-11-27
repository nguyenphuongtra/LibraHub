import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

const roleLabels = { Admin: 'Quản trị viên', Librarian: 'Thủ thư' };

export default function Topbar({ role, title, menuOpen, onMenuOpen }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');

  async function signOut() {
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Không thể đăng xuất. Vui lòng thử lại.');
    }
  }

  return <>
    <header className="admin-topbar">
      <button className="admin-hamburger" type="button" aria-label="Mở điều hướng" aria-expanded={menuOpen} onClick={onMenuOpen}>☰</button>
      <div className="admin-topbar-title">{role === 'Admin' ? 'Quản trị hệ thống' : 'Nghiệp vụ thư viện'} <span>/</span> <strong>{title}</strong></div>
      <div className="admin-topbar-right"><span className="admin-role-tag">{roleLabels[role]}</span><div className="admin-user-circle" aria-hidden="true">{(user?.fullName || user?.email || role[0]).slice(0, 1).toUpperCase()}</div><span className="admin-user-name">{user?.fullName || user?.email}</span><button className="admin-logout" onClick={signOut} type="button">Đăng xuất</button></div>
    </header>
    {logoutError && <p role="alert" className="admin-top-error">{logoutError}</p>}
  </>;
}
