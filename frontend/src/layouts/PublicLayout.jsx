import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ApiError from '../components/feedback/ApiError';

export default function PublicLayout() {
  const { session, logout } = useAuth();
  const [error, setError] = useState(null);
  async function handleLogout() {
    setError(null);
    try { await logout(); } catch (failure) { setError(failure); }
  }
  return (
    <>
      <header>
        <Link to="/books">LibraHub</Link>
        <nav aria-label="Điều hướng chính">
          <Link to="/books">Danh mục sách</Link>
          {session ? <><span>{session.fullName}</span><button onClick={handleLogout}>Đăng xuất</button></> :
            <><Link to="/login">Đăng nhập</Link><Link to="/register">Đăng ký</Link></>}
        </nav>
      </header>
      <main><ApiError error={error} /><Outlet /></main>
    </>
  );
}
