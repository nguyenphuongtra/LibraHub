import { createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import StaffLayout from '../layouts/StaffLayout';
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage';
import LibrarianDashboardPage from '../features/staff/pages/LibrarianDashboardPage';
import BooksManagementPage from '../features/book-management/pages/BooksManagementPage';
import BookManagementDetailPage from '../features/book-management/pages/BookManagementDetailPage';
import BookCopiesManagementPage from '../features/book-management/pages/BookCopiesManagementPage';
import BookListPage from '../features/catalog/pages/BookListPage';
import BookDetailPage from '../features/catalog/pages/BookDetailPage';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import RegisterSuccessPage from '../features/auth/pages/RegisterSuccessPage';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage';
import FeaturePlaceholder from '../components/common/FeaturePlaceholder';
import HomePage from '../features/home/pages/HomePage';
import MyBorrowingsPage from '../features/circulation/pages/MyBorrowingsPage';
import MyReservationsPage from '../features/reservations/pages/MyReservationsPage';
import RenewalRequestsPage from '../features/circulation/pages/RenewalRequestsPage';
import BorrowingCreatePage from '../features/circulation/pages/BorrowingCreatePage';
import ReturnsReceptionPage from '../features/circulation/pages/ReturnsReceptionPage';
import RoleGuard from '../layouts/RoleGuard';
import ReservationsManagementPage from '../features/management/pages/ReservationsManagementPage';
import AcquisitionsManagementPage from '../features/management/pages/AcquisitionsManagementPage';
import MembersManagementPage from '../features/management/pages/MembersManagementPage';
import FinanceManagementPage from '../features/management/pages/FinanceManagementPage';
import CatalogManagementPage from '../features/management/pages/CatalogManagementPage';
import LocationsManagementPage from '../features/management/pages/LocationsManagementPage';
import InventoryReportPage from '../features/management/pages/InventoryReportPage';
import RolesManagementPage from '../features/users/pages/RolesManagementPage';
import AuditLogsPage from '../features/audit/pages/AuditLogsPage';
import PoliciesManagementPage from '../features/policies/pages/PoliciesManagementPage';
import AccountsManagementPage from '../features/users/pages/AccountsManagementPage';
import ProfilePage from '../features/profile/pages/ProfilePage';
import PaymentResultPage from '../features/finance/pages/PaymentResultPage';
import FinesPage from '../features/finance/pages/FinesPage';
export const router = createBrowserRouter([
  {path:'/login',element:<LoginPage/>},
  {path:'/register',element:<RegisterPage/>},
  {path:'/register/success',element:<RegisterSuccessPage/>},
  {path:'/forgot-password',element:<ForgotPasswordPage/>},
  {path:'/reset-password',element:<ResetPasswordPage/>},
  {element:<RoleGuard allowedRoles={['Admin']}/>,children:[
    {path:'/admin',element:<AdminLayout/>,children:[
      {index:true,element:<Navigate to="dashboard" replace/>},
      {path:'dashboard',element:<AdminDashboardPage/>},
      {path:'roles',element:<RolesManagementPage/>},
      {path:'accounts',element:<AccountsManagementPage/>},
      {path:'audit-logs',element:<AuditLogsPage/>},
      {path:'policies',element:<PoliciesManagementPage/>},
      {path:'*',element:<p>Không tìm thấy trang quản trị.</p>},
    ]},
  ]},
  {element:<RoleGuard allowedRoles={['Librarian']}/>,children:[
    {path:'/staff',element:<StaffLayout/>,children:[
      {index:true,element:<Navigate to="dashboard" replace/>},
      {path:'dashboard',element:<LibrarianDashboardPage/>},
      {path:'*',element:<p>Không tìm thấy trang nghiệp vụ.</p>},
    ]},
  ]},
  {element:<RoleGuard allowedRoles={['Admin','Librarian']}/>,children:[
    {path:'/management',element:<StaffLayout/>,children:[
      {index:true,element:<Navigate to="circulation" replace/>},
      {path:'circulation',element:<Navigate to="/management/borrowings" replace/>},
      {path:'borrowings',element:<BorrowingCreatePage/>},
      {path:'returns',element:<ReturnsReceptionPage/>},
      {path:'renewals',element:<RenewalRequestsPage/>},
      {path:'books',element:<BooksManagementPage/>},
      {path:'books/:id',element:<BookManagementDetailPage/>},
      {path:'book-copies',element:<BookCopiesManagementPage/>},
      {path:'copies',element:<Navigate to="/management/book-copies" replace/>},
      {path:'reservations',element:<ReservationsManagementPage/>},
      {path:'acquisitions',element:<AcquisitionsManagementPage/>},
      {path:'catalogs',element:<CatalogManagementPage/>},
      {path:'locations',element:<LocationsManagementPage/>},
      {path:'inventory',element:<InventoryReportPage/>},
      {path:'members',element:<MembersManagementPage/>},
      {path:'finance',element:<FinanceManagementPage/>},
      {path:'*',element:<p>Không tìm thấy trang quản lý.</p>},
    ]},
  ]},
  {element:<PublicLayout/>,children:[
    {path:'/',element:<HomePage/>},
    {path:'/books',element:<BookListPage/>},
    {path:'/books/:id',element:<BookDetailPage/>},
    {path:'/borrowings',element:<MyBorrowingsPage/>},
    {path:'/reservations',element:<MyReservationsPage/>},
    {path:'/fines',element:<FinesPage/>},
    {path:'/notifications',element:<FeaturePlaceholder title="Thông báo"/>},
    {path:'/profile',element:<ProfilePage/>},
    {path:'/payments/result',element:<PaymentResultPage/>},
    {path:'*',element:<p>Không tìm thấy trang.</p>},
  ]}
]);
