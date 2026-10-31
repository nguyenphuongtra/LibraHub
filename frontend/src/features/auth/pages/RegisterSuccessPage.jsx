import { Link, Navigate, useLocation } from 'react-router-dom';
import '../styles/auth.css';
export default function RegisterSuccessPage() {
  const { state } = useLocation();
  const user = state?.user;
  if (!user?.userCode || !user?.email) return <Navigate to="/register" replace />;
  return <div className="auth-success-page"><section className="auth-success-card" aria-labelledby="register-success-title">
    <div className="auth-success-symbol" aria-hidden="true">✓</div>
    <h1 id="register-success-title">Đăng ký thành công!</h1>
    <p>Chào {user.fullName}, chào mừng bạn đến với cộng đồng bạn đọc Thư viện thành phố.</p>
    <div className="auth-member-card">
      <div className="auth-member-head"><strong>THẺ BẠN ĐỌC · LIBRAHUB</strong><span aria-hidden="true">▣</span></div>
      <span>Mã thành viên của bạn</span>
      <strong className="auth-member-code">{user.userCode}</strong>
      <b>{user.fullName}</b>
      <div className="auth-member-bottom"><span>Email</span><strong>{user.email}</strong></div>
    </div>
    <p>Đăng ký tài khoản đã hoàn tất. Thông tin đăng nhập của bạn sử dụng email đã đăng ký.</p>
    <p className="auth-success-note">Hạn mức mượn, thời hạn và phí thành viên sẽ được xác định theo gói thành viên thực tế của thư viện.</p>
    <Link className="auth-success-login" to="/login" replace="true">Đăng nhập ngay</Link>
  </section></div>;
}
