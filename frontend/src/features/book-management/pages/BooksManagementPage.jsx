import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { authorsApi } from '../../catalog/api/authorsApi';
import { categoriesApi } from '../../catalog/api/categoriesApi';
import { publishersApi } from '../../catalog/api/publishersApi';
import { booksApi } from '../../catalog/api/booksApi';
import BookFormDialog from '../components/BookFormDialog';
import { EditIcon, ViewIcon } from '../../../components/ui/icons';
import styles from './BookManagement.module.css';

const PAGE_SIZES = [10, 20, 50];

export default function BooksManagementPage() {
  const client = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [publisherId, setPublisherId] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [sortDirection, setSortDirection] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogBook, setDialogBook] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => { setKeyword(searchInput.trim()); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => { document.title = 'Quản lý sách · LibraHub'; }, []);

  const filters = useMemo(() => ({ keyword, categoryId: categoryId || undefined, publisherId: publisherId || undefined,
    authorId: authorId || undefined, sortBy, sortDirection, page, pageSize }),
  [keyword, categoryId, publisherId, authorId, sortBy, sortDirection, page, pageSize]);
  const booksQuery = useQuery({
    queryKey: ['management', 'books', filters],
    queryFn: ({ signal }) => booksApi.getAll(filters, { signal }),
    placeholderData: (previous) => previous,
  });
  const categoriesQuery = useQuery({ queryKey: ['management', 'categories'], queryFn: ({ signal }) => categoriesApi.getAll({ signal }) });
  const publishersQuery = useQuery({ queryKey: ['management', 'publishers'], queryFn: ({ signal }) => publishersApi.getAll({}, { signal }) });
  const authorsQuery = useQuery({ queryKey: ['management', 'authors'], queryFn: ({ signal }) => authorsApi.getAll({}, { signal }) });
  const saveBook = useMutation({
    mutationFn: ({ id, payload }) => id ? booksApi.update(id, payload) : booksApi.create(payload),
    onSuccess: async (_, variables) => {
      await client.invalidateQueries({ queryKey: ['management', 'books'] });
      await client.invalidateQueries({ queryKey: ['books'] });
      setDialogOpen(false);
      setNotice(variables.id ? 'Đã cập nhật thông tin sách.' : 'Đã thêm đầu sách mới.');
    },
  });

  const result = booksQuery.data;
  const items = result?.items ?? [];
  const total = result?.totalCount ?? 0;
  const pageCount = result?.totalPages ?? 0;

  function openCreate() { saveBook.reset(); setDialogBook(null); setDialogOpen(true); }
  function openEdit(book) { saveBook.reset(); setDialogBook(book); setDialogOpen(true); }
  function handleSave(payload) { saveBook.mutate({ id: dialogBook?.id, payload }); }

  return <div className={styles.page}>
    <header className={styles.pageHeader}><div><span className={styles.eyebrow}>DANH MỤC THƯ VIỆN</span><h1>Quản lý sách</h1><p>Quản lý thông tin đầu sách và liên kết tác giả.</p></div><button type="button" className={styles.primaryButton} onClick={openCreate}>＋ Thêm sách</button></header>
    {notice && <p className={styles.notice} role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Đóng thông báo">×</button></p>}
    <section className={styles.filterPanel} aria-label="Tìm kiếm và lọc sách">
      <label className={`${styles.filterField} ${styles.searchField}`}>Tìm sách<input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tên sách, ISBN hoặc tác giả" /></label>
      <label className={styles.filterField}>Tác giả<select value={authorId} onChange={(event) => { setAuthorId(event.target.value); setPage(1); }}><option value="">Tất cả tác giả</option>{authorsQuery.data?.map((author) => <option key={author.id} value={author.id}>{author.name}</option>)}</select></label>
      <label className={styles.filterField}>Nhà xuất bản<select value={publisherId} onChange={(event) => { setPublisherId(event.target.value); setPage(1); }}><option value="">Tất cả nhà xuất bản</option>{publishersQuery.data?.map((publisher) => <option key={publisher.id} value={publisher.id}>{publisher.name}</option>)}</select></label>
      <label className={styles.filterField}>Thể loại<select value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }}><option value="">Tất cả thể loại</option>{categoriesQuery.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className={styles.filterField}>Sắp xếp<select value={`${sortBy}:${sortDirection}`} onChange={(event) => { const [by, direction] = event.target.value.split(':'); setSortBy(by); setSortDirection(direction); setPage(1); }}><option value="title:asc">Tên A–Z</option><option value="title:desc">Tên Z–A</option><option value="year:desc">Năm mới nhất</option><option value="year:asc">Năm cũ nhất</option><option value="isbn:asc">ISBN tăng dần</option><option value="isbn:desc">ISBN giảm dần</option></select></label>
    </section>
    {(categoriesQuery.error || publishersQuery.error || authorsQuery.error) && <ApiError error={categoriesQuery.error || publishersQuery.error || authorsQuery.error} onRetry={() => { categoriesQuery.refetch(); publishersQuery.refetch(); authorsQuery.refetch(); }} />}
    {booksQuery.error ? <ApiError error={booksQuery.error} onRetry={() => booksQuery.refetch()} /> : booksQuery.isPending ? <div className={styles.tableLoading} role="status" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}<span>Đang tải danh sách sách…</span></div> : items.length === 0 ? <EmptyState title={keyword || categoryId || publisherId || authorId ? 'Không tìm thấy sách phù hợp' : 'Chưa có đầu sách'} description="Điều chỉnh bộ lọc hoặc thêm đầu sách mới vào danh mục." action={<button type="button" className={styles.secondaryButton} onClick={openCreate}>Thêm sách</button>} /> : <>
      <div className={styles.tableSummary}>{total.toLocaleString('vi-VN')} đầu sách</div>
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Sách</th><th>ISBN</th><th>Tác giả</th><th>Nhà xuất bản / Thể loại</th><th>Bản sao</th><th>Thao tác</th></tr></thead><tbody>
        {items.map((book) => <tr key={book.id}>
          <td><div className={styles.bookCell}>{book.coverImageUrl ? <img src={book.coverImageUrl} alt="" /> : <span className={styles.coverPlaceholder}>▤</span>}<div><Link to={`/management/books/${book.id}`} className={styles.bookTitle}>{book.title}</Link><small>{book.publicationYear || '—'}{book.language ? ` · ${book.language}` : ''}</small></div></div></td>
          <td>{book.isbn}</td>
          <td>{book.authors?.length ? book.authors.map((author) => author.name).join(', ') : '—'}</td>
          <td><strong>{book.publisherName || '—'}</strong><small>{book.categoryName || '—'}</small></td>
          <td><strong>{book.totalCopies ?? 0}</strong><small>{book.availableCopies ?? 0} sẵn sàng</small></td>
          <td><div className={styles.rowActions}><Link className={styles.iconAction} to={`/management/books/${book.id}`} aria-label={`Chi tiết ${book.title}`} title="Chi tiết"><ViewIcon /></Link><button type="button" className={styles.iconAction} onClick={() => openEdit(book)} aria-label={`Chỉnh sửa ${book.title}`} title="Chỉnh sửa"><EditIcon /></button></div></td>
        </tr>)}
      </tbody></table></div>
      <Pagination page={page} pageCount={pageCount} from={total ? (page - 1) * pageSize + 1 : 0} to={Math.min(page * pageSize, total)} total={total} pageSize={pageSize} pageSizes={PAGE_SIZES} itemLabel="đầu sách" sizeLabel="sách / trang" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
    </>}
    {dialogOpen && <BookFormDialog book={dialogBook} mutation={{ ...saveBook, mutate: handleSave }} onClose={() => setDialogOpen(false)} />}
  </div>;
}
