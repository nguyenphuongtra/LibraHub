import { Link, useParams } from 'react-router-dom';
import { useBook } from '../hooks/useBooks';
import ApiError from '../../../components/feedback/ApiError';

export default function BookDetailPage() {
  const { id } = useParams();
  const { data: book, isPending, error, refetch } = useBook(id);
  return (
    <section>
      <Link to="/books">Về danh mục</Link>
      {isPending && <p role="status">Đang tải sách…</p>}
      <ApiError error={error} onRetry={() => refetch()} />
      {!error && book && <>
        <h1>{book.title}</h1><p>{book.description}</p>
        <p>ISBN: {book.isbn} · Năm xuất bản: {book.publicationYear}</p>
        <p>{book.categoryName} · {book.publisherName}</p>
      </>}
    </section>
  );
}
