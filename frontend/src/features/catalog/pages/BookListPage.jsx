import { Link, useSearchParams } from 'react-router-dom';
import { useBooks } from '../hooks/useBooks';
import ApiError from '../../../components/feedback/ApiError';

export default function BookListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keywordParam = searchParams.get('keyword') ?? '';
  const filters = {
    keyword: searchParams.get('keyword') || undefined,
    categoryId: searchParams.get('categoryId') || undefined,
    publisherId: searchParams.get('publisherId') || undefined,
  };
  const { data: books = [], isPending, error, refetch } = useBooks(filters);
  function handleSearch(event) {
    event.preventDefault();
    const keyword = String(new FormData(event.currentTarget).get('keyword') ?? '').trim();
    const next = new URLSearchParams(searchParams);
    if (keyword) next.set('keyword', keyword);
    else next.delete('keyword');
    setSearchParams(next);
  }
  return (
    <section>
      <h1>Danh mục sách</h1>
      <form onSubmit={handleSearch}>
        <label htmlFor="keyword">Tìm sách</label>
        <input key={keywordParam} id="keyword" name="keyword" defaultValue={keywordParam} />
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
