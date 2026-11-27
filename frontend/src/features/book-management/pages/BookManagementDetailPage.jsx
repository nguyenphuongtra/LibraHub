import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import { booksApi } from '../../catalog/api/booksApi';
import { bookCopiesApi } from '../api/bookCopiesApi';
import styles from './BookManagement.module.css';

export default function BookManagementDetailPage() {
  const { id } = useParams();
  const [page, setPage] = useState(1);
  const bookQuery = useQuery({ queryKey: ['books', 'detail', id], queryFn: ({ signal }) => booksApi.getById(id, { signal }), enabled: Boolean(id) });
  const copiesQuery = useQuery({ queryKey: ['management', 'book-copies', { bookId: id, page, pageSize: 10 }], queryFn: ({ signal }) => bookCopiesApi.getAll({ bookId: id, page, pageSize: 10 }, { signal }), enabled: Boolean(id) });
  const book = bookQuery.data;

  useEffect(() => { document.title = book ? `${book.title} · Quản lý sách` : 'Chi tiết sách · LibraHub'; }, [book]);

  if (bookQuery.isPending) return <div className={styles.tableLoading} role="status" aria-busy="true"><i /><i /><span>Đang tải thông tin đầu sách…</span></div>;
  if (bookQuery.error) return <ApiError error={bookQuery.error} onRetry={() => bookQuery.refetch()} />;

  const copies = copiesQuery.data?.items ?? [];
  const total = copiesQuery.data?.totalCount ?? 0;
  const pageCount = copiesQuery.data?.totalPages ?? 0;

  return <div className={styles.page}>
    <div className={styles.detailHeader}><Link className={styles.backLink} to="/management/books">← Danh sách sách</Link><Link className={styles.backLink} to={`/management/book-copies?bookId=${encodeURIComponent(book.id)}`}>Quản lý bản sao →</Link></div>
    <section className={styles.detailCard}>
      {book.coverImageUrl ? <img className={styles.detailCover} src={book.coverImageUrl} alt={`Bìa sách ${book.title}`} /> : <div className={`${styles.detailCover} ${styles.detailCoverPlaceholder}`} aria-label="Chưa có ảnh bìa">▤</div>}
      <div className={styles.detailInfo}>
        <span className={styles.eyebrow}>{book.categoryName || 'Đầu sách'}</span><h1>{book.title}</h1><p>ISBN {book.isbn}</p>
        {book.authors?.length > 0 && <ul className={styles.detailAuthors} aria-label="Tác giả">{book.authors.map((author) => <li key={author.id}>{author.name}</li>)}</ul>}
        <div className={styles.detailStats}><span><strong>{book.totalCopies ?? 0}</strong><br />Tổng bản sao</span><span><strong>{book.availableCopies ?? 0}</strong><br />Sẵn sàng</span></div>
        <dl className={styles.detailFacts}>
          <div><dt>Nhà xuất bản</dt><dd>{book.publisherName || '—'}</dd></div><div><dt>Thể loại</dt><dd>{book.categoryName || '—'}</dd></div>
          <div><dt>Năm xuất bản</dt><dd>{book.publicationYear || '—'}</dd></div><div><dt>Ngôn ngữ</dt><dd>{book.language || '—'}</dd></div>
          <div><dt>Số trang</dt><dd>{book.pageCount || '—'}</dd></div><div><dt>Trạng thái</dt><dd>{book.status || '—'}</dd></div>
          {book.description && <div><dt>Mô tả</dt><dd>{book.description}</dd></div>}
        </dl>
      </div>
    </section>
    <section className={styles.copySection}>
      <div className={styles.sectionHeading}><h2>Bản sao vật lý</h2><Link className={styles.backLink} to={`/management/book-copies?bookId=${encodeURIComponent(book.id)}`}>Mở danh sách bản sao</Link></div>
      {copiesQuery.error ? <ApiError error={copiesQuery.error} onRetry={() => copiesQuery.refetch()} /> : copiesQuery.isPending ? <div className={styles.tableLoading} role="status"><i /><i /><span>Đang tải bản sao…</span></div> : copies.length === 0 ? <EmptyState title="Chưa có bản sao" description="Đầu sách này hiện chưa có bản sao trong kho." /> : <>
        <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Mã bản sao</th><th>Vị trí</th><th>Trạng thái</th><th>Tình trạng</th><th>Ngày nhập</th></tr></thead><tbody>{copies.map((copy) => <tr key={copy.id}><td>{copy.copyCode || '—'}</td><td>{copy.locationCode || '—'}</td><td><span className={styles.copyStatus} data-status={copy.status}>{copy.status || '—'}</span></td><td>{copy.condition || '—'}</td><td>{copy.acquisitionDate || '—'}</td></tr>)}</tbody></table></div>
        <Pagination page={page} pageCount={pageCount} from={(page - 1) * 10 + 1} to={Math.min(page * 10, total)} total={total} pageSize={10} itemLabel="bản sao" onPageChange={setPage} />
      </>}
    </section>
  </div>;
}
