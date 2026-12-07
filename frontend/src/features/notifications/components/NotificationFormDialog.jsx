import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ApiError from '../../../components/feedback/ApiError';
import { CloseIcon } from '../../../components/ui/icons';
import { usersApi } from '../../users/api/usersApi';
import { NOTIFICATION_TYPES } from '../utils/notificationDisplay';
import styles from '../pages/NotificationsPage.module.css';

export default function NotificationFormDialog({
  mode = 'create',
  initialValue = null,
  isPending = false,
  error = null,
  onClose,
  onSubmit,
}) {
  const isEdit = mode === 'edit';
  const [userSearch, setUserSearch] = useState('');
  const [userId, setUserId] = useState(initialValue?.userId ?? '');
  const [type, setType] = useState(initialValue?.type ?? 'System');
  const [title, setTitle] = useState(initialValue?.title ?? '');
  const [content, setContent] = useState(initialValue?.content ?? '');
  const [validationError, setValidationError] = useState('');

  const usersQuery = useQuery({
    queryKey: ['users', 'notification-picker', userSearch.trim()],
    queryFn: ({ signal }) =>
      usersApi.getAll(
        {
          pageNumber: 1,
          pageSize: 50,
          searchTerm: userSearch.trim() || undefined,
          isActive: true,
        },
        { signal },
      ),
    enabled: !isEdit,
  });

  const users = useMemo(() => {
    const raw = usersQuery.data;
    return Array.isArray(raw) ? raw : raw?.items ?? [];
  }, [usersQuery.data]);

  const typeOptions = useMemo(() => {
    const hasCurrent = NOTIFICATION_TYPES.some((item) => item.value === type);
    if (!type || hasCurrent) return NOTIFICATION_TYPES;
    return [{ value: type, label: type }, ...NOTIFICATION_TYPES];
  }, [type]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isPending) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPending, onClose]);

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedType = type.trim();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!isEdit && !userId) {
      setValidationError('Vui lòng chọn người nhận thông báo.');
      return;
    }
    if (!trimmedType || trimmedType.length > 30) {
      setValidationError('Loại thông báo không được để trống và tối đa 30 ký tự.');
      return;
    }
    if (!trimmedTitle || trimmedTitle.length > 255) {
      setValidationError('Tiêu đề không được để trống và tối đa 255 ký tự.');
      return;
    }
    if (!trimmedContent || trimmedContent.length > 1000) {
      setValidationError('Nội dung không được để trống và tối đa 1000 ký tự.');
      return;
    }

    setValidationError('');
    if (isEdit) {
      onSubmit({ type: trimmedType, title: trimmedTitle, content: trimmedContent });
    } else {
      onSubmit({ userId, type: trimmedType, title: trimmedTitle, content: trimmedContent });
    }
  }

  return (
    <div
      className={styles.dialogBackdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
    >
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-form-heading"
      >
        <div className={styles.dialogHeader}>
          <div>
            <p className={styles.eyebrow}>{isEdit ? 'CẬP NHẬT THÔNG BÁO' : 'GỬI THÔNG BÁO MỚI'}</p>
            <h2 id="notification-form-heading">
              {isEdit ? 'Chỉnh sửa thông báo' : 'Tạo thông báo cho người dùng'}
            </h2>
          </div>
          <button
            type="button"
            className={styles.iconCloseButton}
            disabled={isPending}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {!isEdit && (
            <div className={styles.field}>
              <label htmlFor="notif-user-search">Tìm người nhận</label>
              <input
                id="notif-user-search"
                type="search"
                className={styles.input}
                placeholder="Nhập tên hoặc email để lọc danh sách…"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                disabled={isPending}
              />
              <label htmlFor="notif-user-id" className={styles.subLabel}>
                Người nhận <span className={styles.required}>*</span>
              </label>
              <select
                id="notif-user-id"
                className={styles.select}
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                disabled={isPending || usersQuery.isPending}
                required
              >
                <option value="">
                  {usersQuery.isPending ? 'Đang tải danh sách người dùng…' : '— Chọn người nhận —'}
                </option>
                {users.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.fullName || item.email} ({item.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isEdit && initialValue?.userFullName && (
            <p className={styles.recipientNote}>
              Người nhận: <strong>{initialValue.userFullName}</strong>
            </p>
          )}

          <div className={styles.field}>
            <label htmlFor="notif-type">
              Loại thông báo <span className={styles.required}>*</span>
            </label>
            <select
              id="notif-type"
              className={styles.select}
              value={type}
              onChange={(event) => setType(event.target.value)}
              disabled={isPending}
              required
            >
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} ({option.value})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <div className={styles.fieldTop}>
              <label htmlFor="notif-title">
                Tiêu đề <span className={styles.required}>*</span>
              </label>
              <span className={styles.charCount}>{title.length}/255</span>
            </div>
            <input
              id="notif-title"
              type="text"
              className={styles.input}
              maxLength={255}
              placeholder="Ví dụ: Nhắc nhở trả sách đúng hạn"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={isPending}
              required
            />
          </div>

          <div className={styles.field}>
            <div className={styles.fieldTop}>
              <label htmlFor="notif-content">
                Nội dung <span className={styles.required}>*</span>
              </label>
              <span className={styles.charCount}>{content.length}/1000</span>
            </div>
            <textarea
              id="notif-content"
              className={styles.textarea}
              rows={4}
              maxLength={1000}
              placeholder="Nhập nội dung chi tiết thông báo…"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              disabled={isPending}
              required
            />
          </div>

          {validationError && (
            <p className={styles.validationError} role="alert">
              {validationError}
            </p>
          )}
          {error && <ApiError error={error} />}

          <div className={styles.dialogActions}>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={isPending}
              onClick={onClose}
            >
              Hủy
            </button>
            <button type="submit" className={styles.primaryButton} disabled={isPending}>
              {isPending
                ? isEdit
                  ? 'Đang lưu…'
                  : 'Đang gửi…'
                : isEdit
                  ? 'Lưu thay đổi'
                  : 'Gửi thông báo'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
