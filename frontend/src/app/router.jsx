import { createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import BookListPage from '../features/catalog/pages/BookListPage';
import BookDetailPage from '../features/catalog/pages/BookDetailPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import FeaturePlaceholder from '../components/common/FeaturePlaceholder';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { element: <PublicLayout />, children: [
    { path: '/', element: <Navigate to="/books" replace /> },
    { path: '/books', element: <BookListPage /> },
    { path: '/books/:id', element: <BookDetailPage /> },
    { path: '/borrowings', element: <FeaturePlaceholder title="Sách đang mượn" /> },
    { path: '/reservations', element: <FeaturePlaceholder title="Đặt trước" /> },
    { path: '/fines', element: <FeaturePlaceholder title="Tiền phạt" /> },
    { path: '/notifications', element: <FeaturePlaceholder title="Thông báo" /> },
    { path: '/profile', element: <FeaturePlaceholder title="Hồ sơ cá nhân" /> },
    { path: '*', element: <p>Không tìm thấy trang.</p> },
  ] },
]);
