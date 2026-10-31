import { Link } from 'react-router-dom';
export default function AuthShell({ registration, children }) {
  return <div className="auth-page">
    <div className="auth-topbar"><Link className="auth-brand" to="/books"><span className="auth-brand-symbol">▥</span><strong>Library Hub</strong></Link><Link className="auth-home" to="/books">Khám phá sách <span aria-hidden="true">↗</span></Link></div>
    <div className="auth-grid"><aside className="auth-editorial">
      <span className="auth-kicker">LIBRARY HUB / THƯ VIỆN SỐ</span>
      <h2>{registration ? <>Mở một tài khoản.<br />Thêm nhiều hành trình.</> : <>Một không gian<br />cho những trang sách.</>}</h2>
      <span className="auth-rule" />
      <p>{registration ? 'Tạo thẻ thư viện số để khám phá, mượn sách và theo dõi mọi hoạt động đọc của bạn.' : 'Khám phá tựa sách yêu thích, theo dõi lượt mượn và tiếp tục hành trình đọc của bạn.'}</p>
      <div className="auth-catalog" aria-hidden="true"><div className="auth-catalog-title">THƯ MỤC / TUYỂN CHỌN</div><div className="auth-books">{[1,2,3,4,5,6].map(i=><span key={i} />)}</div></div>
      <span className="auth-footnote">ĐỌC · KHÁM PHÁ · KẾT NỐI</span>
    </aside><div className="auth-content"><div className="auth-panel">{children}</div></div></div>
  </div>;
}
