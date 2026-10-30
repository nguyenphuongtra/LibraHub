import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import ApiError from '../../../components/feedback/ApiError';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  async function handleSubmit(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    if (payload.password !== payload.confirmPassword) {
      setError({ response: { status: 400, data: { message: 'Mật khẩu xác nhận không khớp.' } } });
      return;
    }
    setPending(true);
    setError(null);
    try { await authApi.register(payload); navigate('/login', { replace: true }); }
    catch (failure) { setError(failure); }
    finally { setPending(false); }
  }
  return (
    <section>
      <h1>Đăng ký</h1>
      <form onSubmit={handleSubmit}>
        <label>Họ tên<input name="fullName" autoComplete="name" maxLength={100} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={100} required /></label>
        <label>Mật khẩu<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={100} required /></label>
        <label>Xác nhận mật khẩu<input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={100} required /></label>
        <button disabled={pending}>{pending ? 'Đang đăng ký…' : 'Đăng ký'}</button>
      </form>
      <ApiError error={error} />
    </section>
  );
}
