import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
export default function AvatarMenu({ onLogout }) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    function close(event) { if (!ref.current?.contains(event.target)) setOpen(false); }
    function escape(event) { if (event.key === 'Escape') setOpen(false); }
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  const letters = (session?.fullName || session?.email || 'TV').trim().split(/\s+/).slice(-2).map(s => s.charAt(0)).join('').toUpperCase();
  return <div className="lh-account" ref={ref}>
    <button className="lh-avatar" type="button" aria-label="Mở menu tài khoản" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(o => !o)}>{letters}</button>
    {open && <div className="lh-account-dropdown" role="menu">
      <div className="lh-account-intro"><strong>{session?.fullName || 'Bạn đọc'}</strong><small>{session?.email}</small></div>
      {session?.role === 'Admin' && <Link role="menuitem" to="/admin/dashboard" onClick={() => setOpen(false)}>Quản trị hệ thống</Link>}
      <Link role="menuitem" to="/profile" onClick={() => setOpen(false)}>Hồ sơ cá nhân</Link>
      <Link role="menuitem" to="/borrowings" onClick={() => setOpen(false)}>Sách đang mượn</Link>
      <button role="menuitem" type="button" onClick={() => { setOpen(false); void onLogout(); }}>Đăng xuất</button>
    </div>}
  </div>;
}
