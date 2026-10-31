import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { authApi } from '../api/authApi';
import ApiError from '../../../components/feedback/ApiError';
import AuthShell from '../components/AuthShell';
import '../styles/auth.css';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirmPassword: '', phoneNumber: '', dateOfBirth: '', address: '', gender: 0 });
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  if (isAuthenticated) return <Navigate to="/books" replace />;
  const set = (event) => setValues(v => ({ ...v, [event.target.name]: event.target.value }));
  function next(event) {
    event.preventDefault();
    if (values.password !== values.confirmPassword) { setError({ response: { status: 400, data: { message: 'Mật khẩu xác nhận không khớp.' } } }); return; }
    setError(null); setStep(1);
  }
  async function submit(event) {
    event.preventDefault();
    setPending(true); setError(null);
    try {
      const registeredUser = await authApi.register({
        ...values, fullName: values.fullName.trim(), email: values.email.trim(),
        phoneNumber: values.phoneNumber.trim() || null,
        dateOfBirth: values.dateOfBirth || null, address: values.address.trim() || null,
        gender: Number(values.gender),
      });
      navigate('/register/success', { replace: true, state: { user: registeredUser } });
    } catch (failure) { setError(failure); }
    finally { setPending(false); }
  }
  return <AuthShell registration>
    <div className="auth-eyebrow">ĐĂNG KÝ THÀNH VIÊN</div>
    <h1>Bắt đầu với Library Hub</h1>
    <p className="auth-subtitle">Tạo tài khoản để sử dụng các tiện ích thư viện.</p>
    <div className="auth-progress"><span className="active" /><span className={step ? 'active' : ''} /></div>
    <div className="auth-progress-label"><span>01 · Tài khoản</span><span>02 · Thông tin cá nhân</span></div>
    <form className="auth-form" onSubmit={step ? submit : next}>
      {!step ? <>
        <label htmlFor="register-name">Họ và tên</label><input id="register-name" name="fullName" value={values.fullName} onChange={set} maxLength={100} placeholder="Họ tên đầy đủ" autoComplete="name" required />
        <label htmlFor="register-email">Email</label><input id="register-email" name="email" type="email" value={values.email} onChange={set} maxLength={100} placeholder="name@example.com" autoComplete="email" required />
        <label htmlFor="register-password">Mật khẩu</label><div className="auth-password"><input id="register-password" name="password" value={values.password} onChange={set} type={visible ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={100} required placeholder="Tối thiểu 8 ký tự" /><button type="button" onClick={() => setVisible(v => !v)}>{visible ? 'Ẩn' : 'Hiện'}</button></div>
        <label htmlFor="register-confirm">Xác nhận mật khẩu</label><input id="register-confirm" name="confirmPassword" value={values.confirmPassword} onChange={set} type={visible ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={100} required />
      </> : <>
        <label htmlFor="register-phone">Số điện thoại (không bắt buộc)</label><input id="register-phone" name="phoneNumber" type="tel" value={values.phoneNumber} onChange={set} maxLength={20} autoComplete="tel" placeholder="Số điện thoại" />
        <label htmlFor="register-birth">Ngày sinh (không bắt buộc)</label><input id="register-birth" name="dateOfBirth" type="date" value={values.dateOfBirth} onChange={set} />
        <label htmlFor="register-gender">Giới tính</label><select id="register-gender" name="gender" value={values.gender} onChange={set}><option value={0}>Không cung cấp</option><option value={1}>Nam</option><option value={2}>Nữ</option></select>
        <label htmlFor="register-address">Địa chỉ (không bắt buộc)</label><input id="register-address" name="address" value={values.address} onChange={set} maxLength={255} autoComplete="street-address" />
      </>}
      <ApiError error={error} />
      <div className="auth-actions">{step === 1 && <button type="button" className="auth-secondary" onClick={() => setStep(0)}>Quay lại</button>}<button type="submit" className="auth-submit" disabled={pending}>{pending ? 'Đang tạo tài khoản…' : step ? 'Hoàn tất đăng ký' : 'Tiếp tục'} <span aria-hidden="true">→</span></button></div>
    </form>
    <p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
  </AuthShell>;
}
