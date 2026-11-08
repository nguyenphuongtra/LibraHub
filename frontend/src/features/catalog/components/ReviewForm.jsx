import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ApiError from '../../../components/feedback/ApiError';
import StarRating, { StarInput } from '../../../components/ui/StarRating';
import { useCreateReview } from '../../reviews/hooks/useReviews';
import styles from './ReviewsTab.module.css';

const MAX_COMMENT = 1000;

export default function ReviewForm({ bookId, user, isAuthenticated, myReview }) {
  const location = useLocation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [validation, setValidation] = useState('');
  const [sent, setSent] = useState(false);
  const create = useCreateReview(bookId);

  if (!isAuthenticated) {
    return (
      <div className={styles.formCard}>
        <h3 className={styles.formTitle}>Chia sẻ cảm nhận của bạn</h3>
        <p className={styles.hint}>
          <Link to="/login" state={{ from: `${location.pathname}${location.search}` }}>Đăng nhập</Link> để viết đánh giá cho cuốn sách này.
        </p>
      </div>
    );
  }

  if (user.role !== 'Member') {
    return (
      <div className={styles.formCard}>
        <h3 className={styles.formTitle}>Đánh giá & nhận xét</h3>
        <p className={styles.hint}>Chỉ tài khoản độc giả mới có thể gửi đánh giá cho sách.</p>
      </div>
    );
  }

  if (myReview) {
    return (
      <div className={styles.formCard}>
        <h3 className={styles.formTitle}>Bạn đã đánh giá sách này</h3>
        <p className={styles.hint}>Cảm ơn bạn đã chia sẻ trải nghiệm đọc của mình.</p>
        <div className={styles.field}>
          <span className={styles.label}>Điểm đánh giá của bạn</span>
          <StarRating value={myReview.rating} size={20} label={`Bạn đã chấm ${myReview.rating} sao`} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="review-comment-done">Nhận xét của bạn</label>
          <textarea
            id="review-comment-done"
            className={styles.textarea}
            value={myReview.comment ?? ''}
            placeholder="Mỗi cuốn sách chỉ được đánh giá một lần."
            disabled
            rows={3}
          />
        </div>
        <button type="button" className={styles.submit} disabled>Gửi đánh giá</button>
      </div>
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (rating < 1) {
      setValidation('Vui lòng chọn số sao trước khi gửi.');
      return;
    }
    setValidation('');
    create.mutate(
      { rating, comment: comment.trim() },
      {
        onSuccess: () => {
          setSent(true);
          setRating(0);
          setComment('');
        },
      },
    );
  }

  return (
    <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
      <h3 className={styles.formTitle}>Chia sẻ cảm nhận của bạn</h3>
      <div className={styles.field}>
        <span className={styles.label} id="review-rating-label">Điểm đánh giá của bạn (1–5 sao)</span>
        <StarInput value={rating} onChange={(value) => { setRating(value); setValidation(''); }} disabled={create.isPending} />
        {validation && <p className={styles.error} role="alert">{validation}</p>}
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="review-comment">Nhận xét của bạn</label>
        <textarea
          id="review-comment"
          className={styles.textarea}
          value={comment}
          maxLength={MAX_COMMENT}
          rows={3}
          placeholder="Chia sẻ điều bạn yêu thích hoặc bài học bạn rút ra từ cuốn sách…"
          disabled={create.isPending}
          onChange={(event) => setComment(event.target.value)}
        />
        <p className={styles.counter}>{comment.length} / {MAX_COMMENT} ký tự</p>
      </div>
      <ApiError error={create.error} />
      {sent && <p className={styles.success} role="status">Cảm ơn bạn! Đánh giá đã được gửi.</p>}
      <button type="submit" className={styles.submit} disabled={create.isPending}>
        {create.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
      </button>
    </form>
  );
}
