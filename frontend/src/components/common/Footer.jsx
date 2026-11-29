import { Link } from 'react-router-dom';
import './Footer.css';

function BookMark() {
  return <span className="lh-footer-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 6.5C9.5 4.8 6.8 4.5 3 5v13c4-.5 6.9-.1 9 1.6 2.1-1.7 5-2.1 9-1.6V5c-3.8-.5-6.5-.2-9 1.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="M12 6.5v13" stroke="currentColor" strokeWidth="1.7"/></svg></span>;
}

export default function Footer({ backOffice = false }) {
  return <footer className={`lh-footer ${backOffice ? 'lh-footer-backoffice' : ''}`}>
    <div className="lh-footer-inner">
      <div className="lh-footer-brand"><BookMark /><div><strong>THƯ VIỆN THÀNH PHỐ</strong><span>Không gian kết nối tri thức và cộng đồng</span></div></div>
      <nav className="lh-footer-links" aria-label="Liên kết cuối trang">
        <Link to="/books">Danh mục sách</Link>
        {!backOffice && <Link to="/borrowings">Sách đang mượn</Link>}
        {!backOffice && <Link to="/profile">Tài khoản</Link>}
        {backOffice && <Link to="/">Trang bạn đọc</Link>}
      </nav>
      <div className="lh-footer-bottom"><span>© {new Date().getFullYear()} Thư viện thành phố</span><span className="lh-footer-status"><i aria-hidden="true" /> Phục vụ cộng đồng mỗi ngày</span></div>
    </div>
  </footer>;
}
