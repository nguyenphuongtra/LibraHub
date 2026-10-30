import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBooks } from '../hooks/useBooks';
import ApiError from '../../../components/feedback/ApiError';

export default function BookListPage() {
  const [keyword, setKeyword] = useState('');
  const [filters, setFilters] = useState({});
  const { data: books = [], isPending, error, refetch } = useBooks(filters);
  function handleSearch(event) {
    event.preventDefault();
    setFilters({ keyword: keyword.trim() || undefined });
  }
  return (
    <section>
      <h1>Danh mục sách</h1>
      <form onSubmit={handleSearch}>
        <label htmlFor="keyword">Tìm sách</label>
        <input id="keyword" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <button type="submit">Tìm kiếm</button>
      </form>
      {isPending && <p role="status">Đang tải sách…</p>}
      <ApiError error={error} onRetry={() => refetch()} />
      {!isPending && !error && books.length === 0 && <p>Chưa có sách phù hợp.</p>}
      {!error && <ul>{books.map((book) => (
        <li key={book.id}>
          <Link to={`/books/${book.id}`}>{book.title}</Link>
          <p>{book.categoryName} · {book.publisherName} · {book.publicationYear}</p>
        </li>
      ))}</ul>}
    </section>
  );
}
