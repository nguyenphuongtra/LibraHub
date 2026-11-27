import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EmptyState from '../../../components/common/EmptyState';
import PageContainer from '../../../components/common/PageContainer';
import ApiError from '../../../components/feedback/ApiError';
import { BookOpenIcon } from '../../../components/ui/icons';
import { useAuth } from '../../../hooks/useAuth';
import { useMyReservationForBook, useReserveBook } from '../../reservations/hooks/useReservations';
import AuthorsTab from '../components/AuthorsTab';
import CopiesPanel from '../components/CopiesPanel';
import DescriptionTab from '../components/DescriptionTab';
import DetailCover from '../components/DetailCover';
import DetailTabs from '../components/DetailTabs';
import RatingSummary from '../components/RatingSummary';
import ReviewsTab from '../components/ReviewsTab';
import SimilarBooks from '../components/SimilarBooks';
import { useBook } from '../hooks/useBooks';
import { useBookAuthors, useBookCopies, useBookReviews, useShelfLocations } from '../hooks/useBookDetail';
import { ratingStats } from '../utils/bookDetail';
import { languageKey, languageLabel } from '../utils/text';
import styles from './BookDetailPage.module.css';

const TABS = [
  { id: 'description', label: 'Mô tả' },
  { id: 'authors', label: 'Tác giả' },
  { id: 'reviews', label: 'Đánh giá' },
  { id: 'similar', label: 'Sách cùng thể loại' },
];

export default function BookDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const bookQuery = useBook(id);
  const copiesQuery = useBookCopies(id);
  const reviewsQuery = useBookReviews(id);
  const authorsQuery = useBookAuthors(id);
  const locationsQuery = useShelfLocations();
  const reservationQuery = useMyReservationForBook(id);
  const reserve = useReserveBook();

  const book = bookQuery.data;
  const authors = authorsQuery.data ?? [];
  const requestedTab = searchParams.get('tab');
  const activeTab = TABS.some((tab) => tab.id === requestedTab) ? requestedTab : 'description';
  const stats = ratingStats(reviewsQuery.data ?? []);

  useEffect(() => {
    document.title = book ? `${book.title} · Thư viện thành phố` : 'Chi tiết sách · Thư viện thành phố';
  }, [book]);

  function changeTab(tab) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (tab === 'description') next.delete('tab');
        else next.set('tab', tab);
        return next;
      },
      { replace: true },
    );
  }

  if (bookQuery.isPending) {
    return (
      <PageContainer className={styles.page}>
        <div className={styles.loading} role="status" aria-busy="true">
          <div className={styles.skeletonCover} />
          <div className={styles.skeletonText}>
            <span /><span /><span />
          </div>
          <span className={styles.srOnly}>Đang tải thông tin sách…</span>
        </div>
      </PageContainer>
    );
  }

  if (bookQuery.error) {
    const notFound = bookQuery.error.response?.status === 404;
    return (
      <PageContainer className={styles.page}>
        {notFound ? (
          <EmptyState
            title="Không tìm thấy sách"
            description="Cuốn sách này không tồn tại hoặc đã bị gỡ khỏi danh mục."
            icon={<span className={styles.emptyIcon}><BookOpenIcon size={22} /></span>}
            action={<Link className={styles.backLink} to="/books">Về danh mục sách</Link>}
          />
        ) : (
          <ApiError error={bookQuery.error} onRetry={() => bookQuery.refetch()} />
        )}
      </PageContainer>
    );
  }

  const categoryLink = book.categoryId ? `/books?category=${encodeURIComponent(book.categoryId)}` : '/books';

  return (
    <PageContainer className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link to="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link to="/books">Danh mục sách</Link>
        {book.categoryName && (
          <>
            <span aria-hidden="true">/</span>
            <Link to={categoryLink}>{book.categoryName}</Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className={styles.current} aria-current="page">{book.title}</span>
      </nav>

      <div className={styles.hero}>
        <DetailCover book={book} authors={authors} />
        <div className={styles.summary}>
          {book.categoryName && <p className={styles.eyebrow}>{book.categoryName}</p>}
          <h1 className={styles.title}>{book.title}</h1>
          {authors.length > 0 && (
            <p className={styles.authors}>
              Tác giả:{' '}
              {authors.map((author, index) => (
                <span key={author.id}>
                  {index > 0 && ', '}
                  <Link to={`/books?author=${encodeURIComponent(author.id)}`}>{author.name}</Link>
                </span>
              ))}
            </p>
          )}
          {book.publisherName && (
            <p className={styles.publisher}>
              Nhà xuất bản:{' '}
              <Link to={`/books?publisher=${encodeURIComponent(book.publisherId)}`}>{book.publisherName}</Link>
            </p>
          )}

          <dl className={styles.facts}>
            <div><dt>ISBN</dt><dd>{book.isbn || '—'}</dd></div>
            <div><dt>Năm xuất bản</dt><dd>{book.publicationYear > 0 ? book.publicationYear : '—'}</dd></div>
            <div>
              <dt>Ngôn ngữ</dt>
              <dd>{book.language ? languageLabel(languageKey(book.language), book.language) : '—'}</dd>
            </div>
            <div><dt>Số trang</dt><dd>{book.pageCount > 0 ? book.pageCount : '—'}</dd></div>
          </dl>

          <RatingSummary stats={stats} />
          <p className={styles.note}>Theo dõi từng bản sao và chọn cách mượn phù hợp bên dưới.</p>
        </div>
      </div>

      <CopiesPanel
        copiesQuery={copiesQuery}
        isAuthenticated={isAuthenticated}
        locations={locationsQuery.data}
        reservation={reservationQuery.data}
        reservationLoading={user?.role === 'Member' && reservationQuery.isPending}
        canReserve={user?.role === 'Member'}
        reserving={reserve.isPending}
        reserveResult={reserve.data}
        reserveError={reserve.error}
        onReserve={() => reserve.mutate({ bookId: book.id })}
      />

      <DetailTabs tabs={TABS} active={activeTab} onChange={changeTab} />
      <div
        className={styles.panelCard}
        role="tabpanel"
        id={`detail-panel-${activeTab}`}
        aria-labelledby={`detail-tab-${activeTab}`}
      >
        {activeTab === 'description' && <DescriptionTab description={book.description} />}
        {activeTab === 'authors' && <AuthorsTab authors={authors} />}
        {activeTab === 'reviews' && (
          <ReviewsTab bookId={book.id} reviewsQuery={reviewsQuery} user={user} isAuthenticated={isAuthenticated} />
        )}
        {activeTab === 'similar' && <SimilarBooks book={book} />}
      </div>
    </PageContainer>
  );
}
