import { createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import BookListPage from '../features/catalog/pages/BookListPage';
import BookDetailPage from '../features/catalog/pages/BookDetailPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <Navigate to="/books" replace /> },
      { path: '/books', element: <BookListPage /> },
      { path: '/books/:id', element: <BookDetailPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <p>Không tìm thấy trang.</p> },
    ],
  },
]);
