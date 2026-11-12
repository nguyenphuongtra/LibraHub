import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ApiError from '../../../components/feedback/ApiError';
import { useAuth } from '../../../hooks/useAuth';
import { useBooks } from '../../catalog/hooks/useBooks';
import { useCategories } from '../../catalog/hooks/useCategories';
import { buildCatalogUrl } from '../utils/homeNavigation';
import searchIcon from '../../../assets/icons/search.svg';
import './home.css';

const colors = ['gold', 'rose', 'lavender', 'mint'];

// API có thể trả về mảng hoặc object phân trang { items, total, page, pageSize }.
function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function BookCard({ book, index }) {
  const color = colors[index % colors.length];
  const coverLabel = book.publisherName || book.categoryName || 'THƯ VIỆN THÀNH PHỐ';
  return (
    <article className="home-book-card">
      <Link to={`/books/${book.id}`} className={`home-book-cover is-${color}`} aria-label={`Xem ${book.title}`}>
        <span>{coverLabel}</span>
        <strong>{book.title}</strong>
      </Link>
      <h3>{book.title}</h3>
      <p>{book.publisherName || 'Chưa cập nhật nhà xuất bản'}</p>
      <div className="home-book-meta">
        <span><i />{book.status || 'Đang phục vụ'}</span>
        <small>{book.publicationYear || 'Chưa rõ năm'}</small>
      </div>
      <div className="home-book-rating">
        <span>{book.categoryName || 'Chưa phân loại'}</span>
        <Link to={`/books/${book.id}`} aria-label={`Mở ${book.title}`}>↗</Link>
      </div>
    </article>
  );
}

function Shelf({ title, books }) {
  if (!books.length) return null;
  return (
    <section className="home-shelf">
      <div className="home-section-heading">
        <h2>{title}</h2>
        <Link to="/books">Xem tất cả →</Link>
      </div>
      <div className="home-book-grid">
        {books.map((book, index) => <BookCard key={`${title}-${book.id}`} book={book} index={index} />)}
      </div>
    </section>
  );
}

function AccountStatus() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return (
      <aside className="home-status">
        <h2>Tài khoản của bạn</h2>
        <p>Đăng nhập để xem sách đang mượn, hạn trả và tiền phạt của bạn.</p>
        <Link className="home-pay" to="/login">Đăng nhập</Link>
        <Link className="home-borrow-link" to="/register">Đăng ký thành viên →</Link>
      </aside>
    );
  }
  return (
    <aside className="home-status">
      <h2>Tài khoản của bạn</h2>
      <p>Xin chào, {user?.fullName || user?.email}</p>
      <div className="home-member-chip">Thành viên · {user?.role || 'Member'}</div>
      <Link className="home-pay" to="/borrowings">Xem sách đang mượn</Link>
      <Link className="home-borrow-link" to="/fines">Xem tiền phạt →</Link>
    </aside>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('');
  const { data: apiCategories } = useCategories();
  const { data: booksData, isPending, error, refetch } = useBooks({
    categoryId: activeCategoryId || undefined,
  });
  const books = useMemo(() => toList(booksData), [booksData]);

  const categories = useMemo(() => {
    const list = toList(apiCategories);
    return [
      { name: 'Tất cả', id: '' },
      ...list.map((item) => ({
        name: item.name,
        id: item.id,
      })),
    ];
  }, [apiCategories]);

  const shelves = useMemo(() => {
    const bookList = Array.isArray(books)
      ? books
      : Array.isArray(books?.items)
        ? books.items
        : Array.isArray(books?.data)
          ? books.data
          : [];
    const newest = [...bookList].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return [
      { title: 'Sách mới nhập', books: newest.slice(0, 4) },
      { title: 'Khám phá nổi bật', books: newest.slice(4, 8) },
      { title: 'Có thể bạn quan tâm', books: newest.slice(8, 12) },
    ].filter((shelf) => shelf.books.length);
  }, [books]);

  function handleSearch(event) {
    event.preventDefault();
    navigate(buildCatalogUrl({ keyword, categoryId: category }));
  }

  function filterByCategory(item) {
    setActiveCategoryId(item.id);
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <p className="home-eyebrow">MỖI TRANG SÁCH, MỘT CHÂN TRỜI MỚI</p>
        <h1>Hôm nay, bạn muốn khám phá điều gì?</h1>
        <p className="home-intro">Khám phá kho sách, tìm cảm hứng và bắt đầu hành trình đọc của riêng bạn.</p>
        <form className="home-search" onSubmit={handleSearch}>
          <label htmlFor="home-keyword"><span>Tìm kiếm sách</span><span className="home-search-input"><img src={searchIcon} alt="" /><input id="home-keyword" name="keyword" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="Tìm theo tên sách, tác giả, ISBN..." /></span></label>
          <label htmlFor="home-category"><span>Danh mục</span><select id="home-category" name="categoryId" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Tất cả thể loại</option>{categories.slice(1).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <button type="submit">Tìm kiếm</button>
        </form>
      </section>

      <div className="home-categories" aria-label="Danh mục nổi bật">
        {categories.map((item) => <button key={item.name} type="button" className={activeCategoryId === item.id ? 'is-active' : ''} aria-pressed={activeCategoryId === item.id} onClick={() => filterByCategory(item)}>{item.name}{item.name !== 'Tất cả' && <span>＋</span>}</button>)}
      </div>

      <div className="home-content-grid">
        <div className="home-shelves">
          {isPending && <p role="status">Đang tải sách từ thư viện…</p>}
          <ApiError error={error} onRetry={() => refetch()} />
          {!isPending && !error && shelves.length === 0 && <p>Thư viện chưa có sách để hiển thị.</p>}
          {!error && shelves.map((shelf) => <Shelf key={shelf.title} {...shelf} />)}
        </div>
        <AccountStatus />
      </div>
    </div>
  );
}