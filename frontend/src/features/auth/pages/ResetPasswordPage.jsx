import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import ApiError from '../../../components/feedback/ApiError';
import { authApi } from '../api/authApi';
import '../styles/auth.css';
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token=params.get('token')||'';
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [pending,setPending]=useState(false);
  const [done,setDone]=useState(false);
  const [error,setError]=useState(null);
  async function submit(e) {e.preventDefault();if(password!==confirm){setError({response:{status:400,data:{message:'Mật khẩu xác nhận không khớp.'}}});return;}setPending(true);setError(null);try{await authApi.resetPassword({token,newPassword:password,confirmPassword:confirm});setDone(true);}catch(err){setError(err);}finally{setPending(false);}}
  return <AuthShell><div className="auth-eyebrow">BẢO MẬT TÀI KHOẢN</div><h1>Đặt lại mật khẩu</h1><p className="auth-subtitle">Tạo mật khẩu mới cho tài khoản thư viện.</p>
  {done?<div role="status" className="auth-status">Mật khẩu đã được thay đổi. Bạn có thể đăng nhập bằng mật khẩu mới. <Link to="/login">Đăng nhập</Link></div>
  : !token?<div className="auth-status" role="alert">Đường dẫn không hợp lệ. <Link to="/forgot-password">Yêu cầu liên kết mới</Link>.</div>
  :<form className="auth-form" onSubmit={submit}><label htmlFor="new-password">Mật khẩu mới</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={100} required value={password} onChange={e=>setPassword(e.target.value)}/><label htmlFor="confirm-password">Xác nhận mật khẩu mới</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={100} required value={confirm} onChange={e=>setConfirm(e.target.value)}/><ApiError error={error}/><button disabled={pending} className="auth-submit">{pending?'Đang xử lý…':'Đặt lại mật khẩu'} <span>→</span></button></form>}
  <p className="auth-switch"><Link to="/login">Quay lại đăng nhập</Link></p></AuthShell>;
}
