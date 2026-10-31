import { Link } from 'react-router-dom';
export default function Footer() {
  return <footer className="lh-footer">
    <div className="lh-footer-inner"><p>© {new Date().getFullYear()} Thư viện thành phố · Kết nối tri thức, mở lối tương lai</p><Link to="/books">Khám phá danh mục sách</Link></div>
  </footer>;
}
