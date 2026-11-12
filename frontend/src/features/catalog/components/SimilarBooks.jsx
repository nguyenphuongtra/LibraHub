import { useAuth } from '../../../hooks/useAuth';
import { useActiveReservationBookIds, useReserveBook } from '../../reservations/hooks/useReservations';
import { useCatalog } from '../hooks/useCatalog';
import BookCard from './BookCard';
import BookCardSkeleton from './BookCardSkeleton';
import styles from './BookDetailTabs.module.css';

const LIMIT = 4;

export default function SimilarBooks({ book }) {
  const { books, capabilities, isPending } = useCatalog();
  const { isAuthenticated } = useAuth();
  const reservedQuery = useActiveReservationBookIds();
  const reserve = useReserveBook();

  const similar = books
    .filter((candidate) => candidate.categoryId === book.categoryId && candidate.id !== book.id)
    .slice(0, LIMIT);

  return (
    <div>
      <h2 className={styles.title}>
        {book.categoryName ? `Tiếp tục khám phá ${book.categoryName}` : 'Sách cùng thể loại'}
      </h2>
      {isPending && (
        <ul className={styles.similar} aria-busy="true">
          {Array.from({ length: LIMIT }, (_, index) => <BookCardSkeleton key={index} />)}
        </ul>
      )}
      {!isPending && similar.length === 0 && <p className={styles.muted}>Chưa có sách khác cùng thể loại.</p>}
      {!isPending && similar.length > 0 && (
        <ul className={styles.similar}>
          {similar.map((item) => (
            <BookCard
              key={item.id}
              book={item}
              showRating={capabilities.hasRatings}
              canReserve={isAuthenticated && Boolean(item.stock) && item.stock.total > 0 && item.stock.available === 0}
              reserved={Boolean(reservedQuery.data?.has(item.id))}
              reserving={reserve.isPending && reserve.variables?.bookId === item.id}
              onReserve={(target) => reserve.mutate({ bookId: target.id })}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
