import { Link } from 'react-router-dom';
import { ArrowUpRightIcon, StarIcon } from '../../../components/ui/icons';
import { authorLine } from '../utils/bookDisplay';
import { formatRating } from '../utils/text';
import BookCover from './BookCover';
import styles from './BookCard.module.css';

function StockStatus({ stock }) {
  if (!stock) return null;
  if (stock.total === 0) {
    return (
      <div className={styles.stockRow}>
        <span className={`${styles.badge} ${styles.neutral}`}>Chưa có bản</span>
        <span>Đang bổ sung vào kho</span>
      </div>
    );
  }
  if (stock.available > 0) {
    return (
      <div className={styles.stockRow}>
        <span className={`${styles.badge} ${styles.available}`}>Còn {stock.available} bản</span>
        <span>Có thể mượn</span>
      </div>
    );
  }
  return (
    <div className={styles.stockRow}>
      <span className={`${styles.badge} ${styles.out}`}>Hết sách</span>
      <span>0 / {stock.total} bản</span>
    </div>
  );
}

function RatingLine({ rating }) {
  if (!rating) return <span>Chưa có đánh giá</span>;
  return (
    <span className={styles.rating}>
      <StarIcon size={13} className={styles.star} />
      <span>{formatRating(rating.average)}</span>
      <span>{rating.count} đánh giá</span>
    </span>
  );
}

export default function BookCard({
  book,
  view = 'grid',
  showRating,
  canReserve,
  reserved,
  reserving,
  onReserve,
}) {
  const authors = authorLine(book.authors);
  const detailPath = `/books/${book.id}`;
  return (
    <li className={view === 'list' ? `${styles.item} ${styles.list}` : styles.item}>
      <article className={styles.card}>
        <BookCover book={book} />
        <div className={styles.body}>
          <h3 className={styles.title}>
            <Link className={styles.titleLink} to={detailPath}>{book.title}</Link>
          </h3>
          {authors && <p className={styles.author}>{authors}</p>}
          {view === 'list' && (
            <p className={styles.facts}>
              {book.categoryName && <span>{book.categoryName}</span>}
              {book.publisherName && <span>{book.publisherName}</span>}
              {book.publicationYear > 0 && <span>{book.publicationYear}</span>}
            </p>
          )}
          <StockStatus stock={book.stock} />
          <div className={styles.metaRow}>
            {showRating ? <RatingLine rating={book.rating} /> : <span />}
            <ArrowUpRightIcon size={16} className={styles.arrow} />
          </div>
        </div>
      </article>
      <div className={styles.actions}>
        <Link className={styles.detail} to={detailPath} aria-label={`Xem chi tiết ${book.title}`}>
          Xem chi tiết
        </Link>
        {canReserve && (
          <button
            type="button"
            className={styles.reserve}
            onClick={() => onReserve(book)}
            disabled={reserved || reserving}
            aria-label={`${reserved ? 'Đã đặt trước' : 'Đặt trước'} ${book.title}`}
          >
            {reserved ? 'Đã đặt trước' : reserving ? 'Đang đặt…' : 'Đặt trước'}
          </button>
        )}
      </div>
    </li>
  );
}
