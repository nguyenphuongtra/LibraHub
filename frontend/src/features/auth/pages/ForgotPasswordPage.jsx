import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import ApiError from '../../../components/feedback/ApiError';
import { authApi } from '../api/authApi';
import '../styles/auth.css';
export default function ForgotPasswordPage() {
  const [email,setEmail] = useState('');
  const [pending,setPending] = useState(false);
  const [done,setDone] = useState(false);
  const [error,setError] = useState(null);
  async function submit(e) { e.preventDefault();setPending(true);setError(null);try { await authApi.forgotPassword({email:email.trim()});setDone(true); } catch(err) {setError(err);} finally {setPending(false);} }
  return <AuthShell><div className="auth-eyebrow">KHÔI PHỤC TÀI KHOẢN</div><h1>Quên mật khẩu?</h1>
    <p className="auth-subtitle">Nhập email bạn đã đăng ký. Nếu tài khoản tồn tại, chúng tôi sẽ gửi đường dẫn đặt lại mật khẩu có hiệu lực trong 15 phút.</p>
    {done ? <div role="status" className="auth-status">Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục đã được gửi. Vui lòng kiểm tra cả thư mục Spam.</div>
    : <form className="auth-form" onSubmit={submit}><label htmlFor="forgot-email">Email tài khoản</label><input id="forgot-email" type="email" autoComplete="email" required maxLength={100} value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/><ApiError error={error}/><button className="auth-submit" disabled={pending}>{pending?'Đang gửi…':'Gửi liên kết khôi phục'} <span>→</span></button></form>}
    <p className="auth-switch"><Link to="/login">← Quay lại đăng nhập</Link></p></AuthShell>;
}
