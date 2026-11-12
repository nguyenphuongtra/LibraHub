import { useState } from 'react';
import ApiError from '../../../components/feedback/ApiError';
import StarRating from '../../../components/ui/StarRating';
import { ChevronDownIcon } from '../../../components/ui/icons';
import { REVIEW_SORTS, formatReviewDate, initialsOf, sortReviews } from '../utils/bookDetail';
import ReviewForm from './ReviewForm';
import styles from './ReviewsTab.module.css';

const PAGE = 5;

export default function ReviewsTab({ bookId, reviewsQuery, user, isAuthenticated }) {
  const [sort, setSort] = useState('newest');
  const [visible, setVisible] = useState(PAGE);
  const reviews = reviewsQuery.data ?? [];
  const myReview = user ? reviews.find((review) => review.userId === user.id) : null;
  const sorted = sortReviews(reviews, sort);

  return (
    <div>
      <h2 className={styles.title}>Đánh giá & nhận xét</h2>
      <ReviewForm bookId={bookId} user={user} isAuthenticated={isAuthenticated} myReview={myReview} />

      <div className={styles.listHead}>
        <h3 className={styles.count}>{reviews.length} đánh giá</h3>
        <div className={styles.sortField}>
          <label className={styles.sortLabel} htmlFor="review-sort">Sắp xếp</label>
          <select id="review-sort" className={styles.sort} value={sort} onChange={(event) => setSort(event.target.value)}>
            {REVIEW_SORTS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <ChevronDownIcon size={14} className={styles.sortChevron} />
        </div>
      </div>

      {reviewsQuery.isPending && <p className={styles.hint}>Đang tải đánh giá…</p>}
      <ApiError error={reviewsQuery.error} onRetry={() => reviewsQuery.refetch()} />
      {!reviewsQuery.isPending && !reviewsQuery.error && reviews.length === 0 && (
        <p className={styles.hint}>Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận.</p>
      )}

      <ul className={styles.list}>
        {sorted.slice(0, visible).map((review) => {
          const mine = user && review.userId === user.id;
          const name = mine ? (user.fullName || 'Bạn') : 'Độc giả';
          return (
            <li key={review.id} className={styles.item}>
              <span className={styles.avatar} aria-hidden="true">{mine ? initialsOf(user.fullName) : 'ĐG'}</span>
              <div className={styles.itemBody}>
                <p className={styles.meta}>
                  <strong>{mine ? `${name} (bạn)` : name}</strong>
                  <span>{formatReviewDate(review.reviewDate ?? review.createdAt)}</span>
                </p>
                <StarRating value={review.rating} size={14} label={`${review.rating} trên 5 sao`} />
                {review.comment && <p className={styles.comment}>{review.comment}</p>}
              </div>
            </li>
          );
        })}
      </ul>

      {sorted.length > visible && (
        <button type="button" className={styles.more} onClick={() => setVisible((value) => value + PAGE)}>
          Xem thêm đánh giá
        </button>
      )}
    </div>
  );
}
