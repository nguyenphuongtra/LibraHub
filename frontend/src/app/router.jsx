import { createBrowserRouter } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage';
import BookListPage from '../features/catalog/pages/BookListPage';
import BookDetailPage from '../features/catalog/pages/BookDetailPage';
import BorrowingsPage from '../features/circulation/pages/BorrowingsPage';
import ReservationsPage from '../features/reservations/pages/ReservationsPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import RegisterSuccessPage from '../features/auth/pages/RegisterSuccessPage';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage';
import FeaturePlaceholder from '../components/common/FeaturePlaceholder';
import HomePage from '../features/home/pages/HomePage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/register/success', element: <RegisterSuccessPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/books', element: <BookListPage /> },
      { path: '/books/:id', element: <BookDetailPage /> },
      { path: '/borrowings', element: <BorrowingsPage /> },
      { path: '/reservations', element: <ReservationsPage /> },
      { path: '/fines', element: <FeaturePlaceholder title="Tiền phạt" /> },
      { path: '/notifications', element: <FeaturePlaceholder title="Thông báo" /> },
      { path: '/profile', element: <FeaturePlaceholder title="Hồ sơ cá nhân" /> },
      { path: '*', element: <p>Không tìm thấy trang.</p> },
    ],
  },
  {path:'/login',element:<LoginPage/>},
  {path:'/register',element:<RegisterPage/>},
  {path:'/register/success',element:<RegisterSuccessPage/>},
  {path:'/forgot-password',element:<ForgotPasswordPage/>},
  {path:'/reset-password',element:<ResetPasswordPage/>},
  {path:'/admin',element:<AdminLayout/>,children:[
    {path:'dashboard',element:<AdminDashboardPage/>},
    {index:true,element:<AdminDashboardPage/>},
  ]},
  {element:<PublicLayout/>,children:[
    {path:'/',element:<HomePage/>},
    {path:'/books',element:<BookListPage/>},
    {path:'/books/:id',element:<BookDetailPage/>},
    {path:'/borrowings',element:<FeaturePlaceholder title="Sách đang mượn"/>},
    {path:'/reservations',element:<FeaturePlaceholder title="Đặt trước"/>},
    {path:'/fines',element:<FeaturePlaceholder title="Tiền phạt"/>},
    {path:'/notifications',element:<FeaturePlaceholder title="Thông báo"/>},
    {path:'/profile',element:<FeaturePlaceholder title="Hồ sơ cá nhân"/>},
    {path:'*',element:<p>Không tìm thấy trang.</p>},
  ]}
]);
