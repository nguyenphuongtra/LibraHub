import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { authorsApi } from '../../catalog/api/authorsApi';
import { categoriesApi } from '../../catalog/api/categoriesApi';
import { publishersApi } from '../../catalog/api/publishersApi';
import { filesApi } from '../../files/api/filesApi';
import { useQueryClient } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import styles from '../pages/BookManagement.module.css';

const currentYear = new Date().getFullYear();

export default function BookFormDialog({ book, mutation, onClose }) {
  const authorsQuery = useQuery({ queryKey: ['management', 'authors'], queryFn: ({ signal }) => authorsApi.getAll({}, { signal }) });
  const categoriesQuery = useQuery({ queryKey: ['management', 'categories'], queryFn: ({ signal }) => categoriesApi.getAll({ signal }) });
  const publishersQuery = useQuery({ queryKey: ['management', 'publishers'], queryFn: ({ signal }) => publishersApi.getAll({}, { signal }) });
  const client = useQueryClient();
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newPublisherName, setNewPublisherName] = useState('');
  const [quickError, setQuickError] = useState('');
  const [publisherId, setPublisherId] = useState(book?.publisherId ?? '');
  const [errors, setErrors] = useState({});
  const [authorIds, setAuthorIds] = useState(book?.authors?.map((author) => author.id) ?? []);
  const [coverImageUrl, setCoverImageUrl] = useState(book?.coverImageUrl ?? '');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');

  useEffect(() => {
    function onKeyDown(event) { if (event.key === 'Escape' && !mutation.isPending) onClose(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mutation.isPending, onClose]);

  function toggleAuthor(id) {
    setAuthorIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      isbn: String(form.get('isbn')).trim(),
      title: String(form.get('title')).trim(),
      description: String(form.get('description')).trim() || null,
      publicationYear: Number(form.get('publicationYear')),
      language: String(form.get('language')).trim() || null,
      pageCount: Number(form.get('pageCount')),
      categoryId: String(form.get('categoryId')),
      publisherId: publisherId || null,
      coverImageUrl: coverImageUrl.trim() || null,
      status: book?.status || 'Active',
      authorIds,
    };
    const nextErrors = {};
    if (!payload.isbn) nextErrors.isbn = 'ISBN là bắt buộc.';
    if (payload.isbn.length > 20) nextErrors.isbn = 'ISBN không được vượt quá 20 ký tự.';
    if (!payload.title) nextErrors.title = 'Tên sách là bắt buộc.';
    if (payload.title.length > 255) nextErrors.title = 'Tên sách không được vượt quá 255 ký tự.';
    if (payload.publicationYear < 1 || payload.publicationYear > currentYear) nextErrors.publicationYear = 'Năm xuất bản không hợp lệ.';
    if (payload.pageCount < 1) nextErrors.pageCount = 'Số trang phải lớn hơn 0.';
    if (!payload.categoryId) nextErrors.categoryId = 'Hãy chọn thể loại.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    mutation.mutate(payload);
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverError('');
    if (!file.type.startsWith('image/')) { setCoverError('Hãy chọn tệp ảnh.'); event.target.value = ''; return; }
    if (file.size > 10 * 1024 * 1024) { setCoverError('Ảnh không được vượt quá 10 MB.'); event.target.value = ''; return; }
    setUploadingCover(true);
    try {
      const result = await filesApi.upload(file);
      setCoverImageUrl(result.downloadUrl || '');
    } catch (error) {
      setCoverError(error.response?.data?.message || 'Không thể tải ảnh lên.');
    } finally { setUploadingCover(false); event.target.value = ''; }
  }

  async function addAuthor() {
    if (!newAuthorName.trim()) return;
    try {
      setQuickError('');
      const author = await authorsApi.create({ name: newAuthorName.trim() });
      await client.invalidateQueries({ queryKey: ['management', 'authors'] });
      setAuthorIds((current) => [...current, author.id]);
      setNewAuthorName('');
    } catch (error) { setQuickError(error.response?.data?.message || 'Không thể tạo tác giả.'); }
  }
  async function addPublisher() {
    if (!newPublisherName.trim()) return;
    try {
      setQuickError('');
      const publisher = await publishersApi.create({ name: newPublisherName.trim() });
      await client.invalidateQueries({ queryKey: ['management', 'publishers'] });
      setPublisherId(publisher.id);
      setNewPublisherName('');
    } catch (error) { setQuickError(error.response?.data?.message || 'Không thể tạo nhà xuất bản.'); }
  }

  const optionsLoading = authorsQuery.isPending || categoriesQuery.isPending || publishersQuery.isPending;
  const optionsError = authorsQuery.error || categoriesQuery.error || publishersQuery.error;

  return <div className={styles.dialogBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !mutation.isPending) onClose(); }}>
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="book-form-title">
      <header className={styles.dialogHeader}><div><span className={styles.eyebrow}>DANH MỤC THƯ VIỆN</span><h2 id="book-form-title">{book ? 'Chỉnh sửa sách' : 'Thêm đầu sách'}</h2></div><button type="button" className={styles.iconButton} onClick={onClose} disabled={mutation.isPending} aria-label="Đóng">×</button></header>
      {optionsError ? <ApiError error={optionsError} onRetry={() => { authorsQuery.refetch(); categoriesQuery.refetch(); publishersQuery.refetch(); }} /> : optionsLoading ? <p role="status" className={styles.formLoading}>Đang tải dữ liệu danh mục…</p> : <form onSubmit={submit} noValidate>
        <div className={styles.formGrid}>
          <label className={styles.field}>Tên sách *<input name="title" maxLength="255" defaultValue={book?.title ?? ''} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-error' : undefined} />{errors.title && <small id="title-error">{errors.title}</small>}</label>
          <label className={styles.field}>ISBN *<input name="isbn" maxLength="20" defaultValue={book?.isbn ?? ''} aria-invalid={Boolean(errors.isbn)} aria-describedby={errors.isbn ? 'isbn-error' : undefined} />{errors.isbn && <small id="isbn-error">{errors.isbn}</small>}</label>
          <label className={styles.field}>Nhà xuất bản (có thể bổ sung sau)<select name="publisherId" value={publisherId} onChange={(event) => setPublisherId(event.target.value)}><option value="">Chưa xác định</option>{publishersQuery.data?.map((publisher) => <option key={publisher.id} value={publisher.id}>{publisher.name}</option>)}</select></label>
          <label className={styles.field}>Thể loại *<select name="categoryId" defaultValue={book?.categoryId ?? ''} aria-invalid={Boolean(errors.categoryId)}><option value="">Chọn thể loại</option>{categoriesQuery.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{errors.categoryId && <small>{errors.categoryId}</small>}</label>
          <label className={styles.field}>Năm xuất bản *<input name="publicationYear" type="number" min="1" max={currentYear} defaultValue={book?.publicationYear ?? currentYear} aria-invalid={Boolean(errors.publicationYear)} />{errors.publicationYear && <small>{errors.publicationYear}</small>}</label>
          <label className={styles.field}>Ngôn ngữ<input name="language" maxLength="50" defaultValue={book?.language ?? ''} /></label>
          <label className={styles.field}>Số trang *<input name="pageCount" type="number" min="1" defaultValue={book?.pageCount ?? 1} aria-invalid={Boolean(errors.pageCount)} />{errors.pageCount && <small>{errors.pageCount}</small>}</label>
          <label className={styles.field}>Ảnh bìa (URL)<input name="coverImageUrl" type="url" maxLength="500" value={coverImageUrl.startsWith('/api/files/') ? '' : coverImageUrl} onChange={(event) => { setCoverImageUrl(event.target.value); setCoverError(''); }} placeholder="https://…" /></label>
          <div className={styles.coverUpload}><label htmlFor="book-cover-upload">Hoặc tải ảnh bìa lên</label><input id="book-cover-upload" type="file" accept="image/*" onChange={uploadCover} disabled={uploadingCover || mutation.isPending} />{uploadingCover && <span role="status" className={styles.coverHint}>Đang tải ảnh lên…</span>}{coverError && <span role="alert">{coverError}</span>}{coverImageUrl && <div className={styles.coverPreview}><img src={coverImageUrl} alt="Xem trước ảnh bìa" /><span>Ảnh bìa đã chọn</span><button type="button" className={styles.secondaryButton} onClick={() => { setCoverImageUrl(''); setCoverError(''); }}>Xóa ảnh</button></div>}<span className={styles.coverHint}>Định dạng ảnh, dung lượng tối đa 10 MB.</span></div>
          <label className={`${styles.field} ${styles.fullField}`}>Mô tả<textarea name="description" rows="4" defaultValue={book?.description ?? ''} /></label>
          <fieldset className={`${styles.field} ${styles.fullField} ${styles.authorField}`}><legend>Tác giả (không bắt buộc) · đã chọn {authorIds.length}</legend>{authorsQuery.data?.length ? <div className={styles.authorChoices}>{authorsQuery.data.map((author) => <label key={author.id}><input type="checkbox" checked={authorIds.includes(author.id)} onChange={() => toggleAuthor(author.id)} /><span>{author.name}</span></label>)}</div> : <p>Chưa có tác giả khả dụng.</p>}<div><input aria-label="Tên tác giả mới" value={newAuthorName} onChange={(event) => setNewAuthorName(event.target.value)} placeholder="Tên tác giả mới" /><button type="button" onClick={addAuthor}>＋ Tạo tác giả</button></div></fieldset>
          <div className={`${styles.field} ${styles.fullField}`}><label>Nhà xuất bản mới<input value={newPublisherName} onChange={(event) => setNewPublisherName(event.target.value)} placeholder="Tên nhà xuất bản" /></label><button type="button" onClick={addPublisher}>＋ Tạo nhà xuất bản</button></div>
          {quickError && <p className={`${styles.field} ${styles.fullField}`} role="alert">{quickError}</p>}
        </div>
        <ApiError error={mutation.error} />
        <footer className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={onClose} disabled={mutation.isPending}>Hủy</button><button type="submit" className={styles.primaryButton} disabled={mutation.isPending || uploadingCover}>{uploadingCover ? 'Đang tải ảnh…' : mutation.isPending ? 'Đang lưu…' : book ? 'Lưu thay đổi' : 'Thêm sách'}</button></footer>
      </form>}
    </section>
  </div>;
}
