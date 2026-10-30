import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import ApiError from '../../../components/feedback/ApiError';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  async function handleSubmit(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(null);
    try { await login(payload); navigate('/books', { replace: true }); }
    catch (failure) { setError(failure); }
    finally { setPending(false); }
  }
  return (
    <section>
      <h1>Đăng nhập</h1>
      <form onSubmit={handleSubmit}>
        <label>Email<input name="email" type="email" autoComplete="username" maxLength={100} required /></label>
        <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
        <button disabled={pending}>{pending ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <ApiError error={error} />
      <Link to="/register">Tạo tài khoản</Link>
    </section>
  );
}
