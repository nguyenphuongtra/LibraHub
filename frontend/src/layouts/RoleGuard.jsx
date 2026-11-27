import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleGuard({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (!allowedRoles.includes(user?.role)) {
    const destination = user?.role === 'Librarian' ? '/staff/dashboard' : '/';
    return <Navigate to={destination} replace state={{ denied: true }} />;
  }

  return <Outlet />;
}
