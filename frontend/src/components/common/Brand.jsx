import { Link } from 'react-router-dom';
export default function Brand({ compact = false }) {
  return <Link to="/books" className="lh-brand" aria-label="Thư viện thành phố - Trang chủ">
    <span className="lh-brand-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 6.5C9.5 4.8 6.8 4.5 3 5v13c4-.5 6.9-.1 9 1.6 2.1-1.7 5-2.1 9-1.6V5c-3.8-.5-6.5-.2-9 1.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M12 6.5v13" stroke="currentColor" strokeWidth="1.8"/></svg></span>
    {!compact && <span className="lh-brand-copy"><strong>THƯ VIỆN THÀNH PHỐ</strong><small>Kết nối tri thức, mở lối tương lai</small></span>}
  </Link>;
}
