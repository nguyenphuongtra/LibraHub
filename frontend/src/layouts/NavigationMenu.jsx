import { NavLink } from 'react-router-dom';

const menus = {
  Admin: [
    { section: 'TỔNG QUAN', items: [{ to: '/admin/dashboard', label: 'Dashboard', symbol: '▦' }] },
    { section: 'QUẢN LÝ THƯ VIỆN', items: [
      { to: '/management/books', label: 'Quản lý sách', symbol: '▤' },
      { to: '/management/book-copies', label: 'Quản lý bản sao', symbol: '▥' },
      { to: '/management/inventory', label: 'Báo cáo tồn kho', symbol: '▧' },
      { to: '/management/catalogs', label: 'Danh mục thư viện', symbol: '☷' },
      { to: '/management/locations', label: 'Vị trí kho', symbol: '⌖' },
      { to: '/management/borrowings', label: 'Lập phiếu mượn', symbol: '↗' },
      { to: '/management/returns', label: 'Nhận trả sách', symbol: '↙' },
      { to: '/management/reservations', label: 'Đặt trước', symbol: '◷' },
      { to: '/management/members', label: 'Bạn đọc', symbol: '♙' },
      { to: '/management/finance', label: 'Tài chính', symbol: '◇' },
    ] },
    { section: 'HỆ THỐNG', items: [
      { to: '/admin/roles', label: 'Vai trò và quyền', symbol: '⚿' },
      { to: '/admin/accounts', label: 'Quản lý tài khoản', symbol: '♙' },
      { to: '/admin/audit-logs', label: 'Nhật ký hoạt động', symbol: '☷' },
      { to: '/admin/policies', label: 'Chính sách', symbol: '⚙' },
    ] },
  ],
  Librarian: [
    { section: 'NGHIỆP VỤ', items: [
      { to: '/staff/dashboard', label: 'Dashboard', symbol: '▦' },
      { to: '/management/books', label: 'Quản lý sách', symbol: '▤' },
      { to: '/management/book-copies', label: 'Quản lý bản sao', symbol: '▥' },
      { to: '/management/borrowings', label: 'Lập phiếu mượn', symbol: '↗' },
      { to: '/management/returns', label: 'Nhận trả sách', symbol: '↙' },
      { to: '/management/reservations', label: 'Đặt trước', symbol: '◷' },
      { to: '/management/renewals', label: 'Yêu cầu gia hạn', symbol: '↻' },
      { to: '/management/acquisitions', label: 'Nhập sách', symbol: '⇩' },
      { to: '/management/inventory', label: 'Báo cáo tồn kho', symbol: '▧' },
      { to: '/management/catalogs', label: 'Danh mục thư viện', symbol: '☷' },
      { to: '/management/locations', label: 'Vị trí kho', symbol: '⌖' },
      { to: '/management/members', label: 'Bạn đọc', symbol: '♙' },
      { to: '/management/finance', label: 'Tài chính', symbol: '◇' },
    ] },
  ],
};

export default function NavigationMenu({ role, onNavigate }) {
  const sections = menus[role] || [];
  return <nav aria-label={role === 'Admin' ? 'Điều hướng quản trị' : 'Điều hướng nghiệp vụ'}>
    {sections.map(({ section, items }) => <div className="admin-nav-section" key={section}>
      <div className="admin-nav-heading">{section}</div>
      {items.map(item => <NavLink key={item.to} to={item.to} onClick={onNavigate}
        className={({ isActive }) => `admin-nav-link ${isActive ? 'is-active' : ''}`}>
        <span aria-hidden="true">{item.symbol}</span>{item.label}
      </NavLink>)}
    </div>)}
  </nav>;
}
