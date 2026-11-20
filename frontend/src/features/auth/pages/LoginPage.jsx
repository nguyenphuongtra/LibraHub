import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import ApiError from '../../../components/feedback/ApiError';
import AuthShell from '../components/AuthShell';
import '../styles/auth.css';
import { GoogleLogin } from '@react-oauth/google';

export default function LoginPage() {
  const { login, googleLogin, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  if (isAuthenticated) return <Navigate to="/" replace />;
  const next = location.state?.from;
  const destination = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    setPending(true);
    try {
      await login({ email: String(data.get('email')).trim(), password: String(data.get('password')) });
      navigate(destination, { replace: true });
    } catch (failure) { setError(failure); }
    finally { setPending(false); }
  }
  async function handleGoogleSuccess(response) {
    setError(null);
    setPending(true);

    try {
      await googleLogin(response.credential);

      navigate(destination, { replace: true });
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
    }
  }
  return <AuthShell registration={false}>
    <div className="auth-eyebrow">CHÀO MỪNG TRỞ LẠI</div>
    <h1>Đăng nhập tài khoản</h1>
    <p className="auth-subtitle">Truy cập thư viện và quản lý tài khoản của bạn.</p>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label htmlFor="login-email">Địa chỉ email</label>
      <input id="login-email" name="email" type="email" placeholder="name@example.com" maxLength={100} autoComplete="username" required />
      <label htmlFor="login-password">Mật khẩu</label>
      <div className="auth-password"><input id="login-password" name="password" type={visible ? 'text' : 'password'} placeholder="Nhập mật khẩu" autoComplete="current-password" required /><button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>{visible ? 'Ẩn' : 'Hiện'}</button></div>
      <div className="auth-help"><span>Đăng nhập an toàn với tài khoản thư viện</span><span><Link to="/forgot-password">Quên mật khẩu?</Link></span></div>
      <ApiError error={error} />
      <button className="auth-submit" type="submit" disabled={pending}>{pending ? 'Đang đăng nhập…' : 'Đăng nhập'} <span aria-hidden="true">→</span></button>
    </form>
    <div className="auth-divider">
      <span>HOẶC</span>
    </div>

    <div className="google-login">
      <GoogleLogin
        onSuccess={handleGoogleSuccess}
        onError={() => {
          setError({
            response: {
              status: 400,
              data: {
                message: 'Không thể đăng nhập bằng Google.'
              }
            }
          });
        }}
        theme="outline"
        size="large"
        text="continue_with"
        shape="rectangular"
        width="100%"
      />
    </div>
    <p className="auth-switch">Chưa có tài khoản? <Link to="/register">Đăng ký thành viên</Link></p>
  </AuthShell>;
}
