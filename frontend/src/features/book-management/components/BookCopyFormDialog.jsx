import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { booksApi } from '../../catalog/api/booksApi';
import { locationsApi } from '../../acquisitions/api/locationsApi';
import ApiError from '../../../components/feedback/ApiError';
import styles from '../pages/BookManagement.module.css';

export default function BookCopyFormDialog({ copy, initialBookId = '', mutation, onClose }) {
  const [bookId, setBookId] = useState(initialBookId || copy?.bookId || '');
  const [bookSearch, setBookSearch] = useState('');
  const [errors, setErrors] = useState({});
  const booksQuery = useQuery({
    queryKey: ['management', 'copy-book-options', bookSearch],
    queryFn: ({ signal }) => booksApi.getAll({ keyword: bookSearch || undefined, page: 1, pageSize: 50 }, { signal }),
    enabled: !copy,
  });
  const locationsQuery = useQuery({
    queryKey: ['management', 'locations'],
    queryFn: ({ signal }) => locationsApi.getAll({ signal }),
  });

  useEffect(() => {
    function onKeyDown(event) { if (event.key === 'Escape' && !mutation.isPending) onClose(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mutation.isPending, onClose]);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const copyCode = String(form.get('copyCode')).trim();
    const locationId = String(form.get('locationId')) || null;
    const condition = String(form.get('condition') || 'New');
    const rawPrice = String(form.get('price')).trim();
    const price = rawPrice === '' ? null : Number(rawPrice);
    const nextErrors = {};
    if (!copy && !bookId) nextErrors.bookId = 'Hãy chọn đầu sách.';
    if (copyCode.length > 50) nextErrors.copyCode = 'Mã bản sao không được vượt quá 50 ký tự.';
    if (price !== null && (!Number.isFinite(price) || price < 0)) nextErrors.price = 'Giá không được âm.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = copy
      ? { copyCode, locationId, price, condition, status: condition === 'Damaged' || condition === 'Lost' ? condition : 'Available' }
      : {
          bookId,
          copyCode: copyCode || null,
          locationId,
          acquisitionDate: String(form.get('acquisitionDate')) || null,
          price,
          status: 'Available',
          condition: 'New',
        };
    mutation.mutate(payload);
  }

  const optionsError = !copy && booksQuery.error ? booksQuery.error : locationsQuery.error;
  const isLoadingOptions = (!copy && booksQuery.isPending) || locationsQuery.isPending;

  return <div className={styles.dialogBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !mutation.isPending) onClose(); }}>
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="copy-form-title">
      <header className={styles.dialogHeader}><div><span className={styles.eyebrow}>KHO SÁCH</span><h2 id="copy-form-title">{copy ? 'Chỉnh sửa bản sao' : 'Thêm bản sao'}</h2></div><button type="button" className={styles.iconButton} onClick={onClose} disabled={mutation.isPending} aria-label="Đóng">×</button></header>
      {optionsError ? <ApiError error={optionsError} onRetry={() => { booksQuery.refetch(); locationsQuery.refetch(); }} /> : isLoadingOptions ? <p role="status" className={styles.formLoading}>Đang tải sách và vị trí…</p> : <form onSubmit={submit} noValidate>
        <div className={styles.formGrid}>
          {!copy && <>
            <label className={`${styles.field} ${styles.fullField}`}>Tìm đầu sách<input type="search" value={bookSearch} onChange={(event) => setBookSearch(event.target.value)} placeholder="Tên sách, ISBN hoặc tác giả" /></label>
            <label className={`${styles.field} ${styles.fullField}`}>Đầu sách *<select value={bookId} onChange={(event) => setBookId(event.target.value)} aria-invalid={Boolean(errors.bookId)}><option value="">Chọn đầu sách</option>{booksQuery.data?.items?.map((book) => <option key={book.id} value={book.id}>{book.title} · {book.isbn}</option>)}</select>{errors.bookId && <small>{errors.bookId}</small>}</label>
          </>}
          {copy && <div className={`${styles.field} ${styles.fullField}`}><span>Đầu sách</span><div className={styles.readOnlyValue}>{copy.bookTitle || '—'}</div></div>}
          <label className={styles.field}>Mã bản sao<input name="copyCode" maxLength="50" defaultValue={copy?.copyCode ?? ''} aria-invalid={Boolean(errors.copyCode)} />{errors.copyCode && <small>{errors.copyCode}</small>}</label>
          <label className={styles.field}>Vị trí kệ<select name="locationId" defaultValue={copy?.locationId ?? ''}>{!copy?.locationId && <option value="">Chưa gán vị trí</option>}{locationsQuery.data?.filter((location) => location.status).map((location) => <option key={location.id} value={location.id}>{location.code}{location.description ? ` · ${location.description}` : ''}</option>)}</select></label>
          {copy && <label className={styles.field}>Tình trạng bản sao<select name="condition" defaultValue={copy.condition || 'Good'}><option value="New">Mới</option><option value="Good">Tốt</option><option value="Worn">Sờn / cũ</option><option value="Damaged">Hư hỏng</option><option value="Lost">Thất lạc</option></select><small>Hư hỏng / thất lạc sẽ đồng bộ trạng thái kho; bản đang mượn hoặc được giữ không thể chỉnh sửa.</small></label>}
          {!copy && <label className={styles.field}>Ngày nhập<input name="acquisitionDate" type="date" /></label>}
          <label className={styles.field}>Giá nhập (VND)<input name="price" type="number" min="0" step="0.01" defaultValue={copy?.price ?? ''} aria-invalid={Boolean(errors.price)} />{errors.price && <small>{errors.price}</small>}</label>
          <div className={styles.readOnlyGroup}><span>Trạng thái</span><strong>{copy?.status || 'Available'}</strong><small>Được quản lý bởi quy trình mượn/trả và đặt trước.</small></div>
          <div className={styles.readOnlyGroup}><span>Tình trạng</span><strong>{copy?.condition || 'New'}</strong><small>Chỉ cập nhật trong quy trình nghiệp vụ phù hợp.</small></div>
        </div>
        <ApiError error={mutation.error} />
        <footer className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={onClose} disabled={mutation.isPending}>Hủy</button><button type="submit" className={styles.primaryButton} disabled={mutation.isPending}>{mutation.isPending ? 'Đang lưu…' : copy ? 'Lưu thay đổi' : 'Thêm bản sao'}</button></footer>
      </form>}
    </section>
  </div>;
}
