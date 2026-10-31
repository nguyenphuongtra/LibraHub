import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/common/Header';
import Footer from '../components/common/Footer';
import ApiError from '../components/feedback/ApiError';
import '../styles/library-shell.css';
import { useAuth } from '../hooks/useAuth';

export default function PublicLayout() {
  const { logout } = useAuth();
  const [error, setError] = useState(null);
  async function handleLogout() {
    setError(null);
    try { await logout(); } catch (failure) { setError(failure); }
  }
  return <div className="lh-shell">
    <Header onLogout={handleLogout} />
    <main id="main-content" className="lh-main"><div className="lh-layout-errors"><ApiError error={error} /></div><Outlet /></main>
    <Footer />
  </div>;
}
