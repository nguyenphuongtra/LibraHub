import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../../../components/common/PageContainer';
import EmptyState from '../../../components/common/EmptyState';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import { BookOpenIcon, CloseIcon, InfoIcon } from '../../../components/ui/icons';
import BookCover from '../../catalog/components/BookCover';
import { authorLine } from '../../catalog/utils/bookDisplay';
import { useAuth } from '../../../hooks/useAuth';
import { useCancelReservation, useMyReservations } from '../hooks/useReservations';
import styles from './ReservationsPage.module.css';

function formatDate(dateString) {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function getStatusBadge(statusKey, stylesObj) {
  switch (statusKey) {
    case 'ready':
      return { label: 'Sẵn sàng nhận', className: stylesObj.badgeReady };
    case 'waiting':
      return { label: 'Đang chờ', className: stylesObj.badgeWaiting };
    case 'expired':
      return { label: 'Hết hạn', className: stylesObj.badgeExpired };
    case 'cancelled':
      return { label: 'Đã hủy', className: stylesObj.badgeCancelled };
    case 'completed':
      return { label: 'Đã nhận', className: stylesObj.badgeQueue };
    default:
      return { label: 'Đang chờ', className: stylesObj.badgeWaiting };
  }
}

export default function ReservationsPage() {
  const { isAuthenticated } = useAuth();
  const {
    reservations,
    counts,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyReservations();
  const cancelMutation = useCancelReservation();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const totalItems = reservations.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedReservations = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return reservations.slice(start, start + pageSize);
  }, [reservations, safePage, pageSize]);

  const handleCancel = async (reservation) => {
    if (!reservation?.id) return;
    setFeedback(null);
    setCancellingId(reservation.id);
    try {
      await cancelMutation.mutateAsync(reservation.id);
      const bookTitle = reservation.book?.title || 'sách đã chọn';
      setFeedback({
        type: 'success',
        message: `Đã hủy lượt đặt trước cho "${bookTitle}".`,
      });
    } catch (err) {
      const apiMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.message ||
        'Không thể hủy lượt đặt trước. Vui lòng thử lại.';
      setFeedback({
        type: 'error',
        message: apiMsg,
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <PageContainer>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span className={styles.breadcrumbCurrent}>Đặt trước của tôi</span>
      </nav>

      <header className={styles.header}>
        <h1 className={styles.title}>Đặt trước của tôi</h1>
        <p className={styles.subtitle}>
          Theo dõi hàng đợi và đến nhận sách khi thư viện thông báo sẵn sàng.
        </p>
      </header>

      {!isAuthenticated ? (
        <EmptyState
          icon={<BookOpenIcon width={28} height={28} />}
          title="Vui lòng đăng nhập để xem lượt đặt trước"
          description="Bạn cần đăng nhập tài khoản bạn đọc để theo dõi hàng đợi đặt trước và quản lý lượt giữ sách."
          action={
            <Link to="/login" className={styles.loginBtn}>
              Đăng nhập ngay
            </Link>
          }
        />
      ) : (
        <>
          <section className={styles.summaryStrip} aria-label="Tổng quan lượt đặt trước">
            <span className={styles.summaryTotal}>{counts.total} lượt đặt trước</span>
            <div className={styles.summaryBreakdown}>
              <span>{counts.waiting} đang chờ</span>
              <span className={styles.dot} aria-hidden="true">·</span>
              <span>{counts.ready} sẵn sàng nhận</span>
              <span className={styles.dot} aria-hidden="true">·</span>
              <span>{counts.expired} hết hạn</span>
              <span className={styles.dot} aria-hidden="true">·</span>
              <span>{counts.cancelled} đã hủy</span>
            </div>
          </section>

          {feedback ? (
            <div
              className={`${styles.feedbackBanner} ${
                feedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess
              }`}
              role="status"
            >
              <span>{feedback.message}</span>
              <button
                type="button"
                className={styles.feedbackClose}
                onClick={() => setFeedback(null)}
                aria-label="Đóng thông báo"
              >
                <CloseIcon width={16} height={16} />
              </button>
            </div>
          ) : null}

          {isError ? (
            <ApiError
              error={error}
              title="Không tải được danh sách đặt trước"
              onRetry={refetch}
            />
          ) : isLoading ? (
            <div className={styles.tableCard}>
              <div className={styles.skeletonWrap} aria-label="Đang tải dữ liệu">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className={styles.skeletonRow} />
                ))}
              </div>
            </div>
          ) : reservations.length === 0 ? (
            <div className={styles.tableCard}>
              <EmptyState
                icon={<BookOpenIcon width={28} height={28} />}
                title="Bạn chưa có lượt đặt trước nào"
                description="Khi sách bạn muốn mượn đã hết bản sao có sẵn, bạn có thể đặt trước trên trang Danh mục sách để được ưu tiên khi có người trả."
                action={
                  <Link to="/books" className={styles.loginBtn}>
                    Khám phá danh mục sách
                  </Link>
                }
              />
            </div>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Sách</th>
                      <th>Ngày đặt</th>
                      <th>Hàng đợi</th>
                      <th>Hạn giữ</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedReservations.map((item) => {
                      const book = item.book;
                      const bookTitle = book?.title || 'Đầu sách thư viện';
                      const bookAuthor = book ? authorLine(book) : 'Đang cập nhật tác giả';
                      const reservedDateFormatted = formatDate(item.reservationDate || item.createdAt);
                      const expiredDateFormatted = formatDate(item.expiredDate);
                      const isReady = item.statusKey === 'ready';
                      const isWaiting = item.statusKey === 'waiting';
                      const canCancel = isReady || isWaiting;
                      const statusBadge = getStatusBadge(item.statusKey, styles);
                      const isCancellingThis =
                        cancellingId === item.id && cancelMutation.isPending;

                      return (
                        <Fragment key={item.id}>
                          {isReady ? (
                            <tr className={styles.rowReadyBanner}>
                              <td colSpan={6}>
                                <div className={styles.readyAlertText}>
                                  <span>
                                    Sách đã sẵn sàng! Vui lòng đến nhận
                                    {expiredDateFormatted ? ` trước ${expiredDateFormatted}` : ' sớm tại quầy thư viện'}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          ) : null}
                          <tr className={isReady ? styles.rowReady : styles.row}>
                            <td className={styles.cell}>
                              <div className={styles.bookCell}>
                                <Link
                                  to={item.bookId ? `/books/${item.bookId}` : '/books'}
                                  className={styles.coverThumb}
                                >
                                  <BookCover
                                    title={bookTitle}
                                    coverUrl={book?.coverImageUrl}
                                    seed={item.bookId || item.id}
                                  />
                                </Link>
                                <div className={styles.bookInfo}>
                                  <Link
                                    to={item.bookId ? `/books/${item.bookId}` : '/books'}
                                    className={styles.bookTitle}
                                  >
                                    {bookTitle}
                                  </Link>
                                  <span className={styles.bookAuthor}>{bookAuthor}</span>
                                </div>
                              </div>
                            </td>

                            <td className={styles.cell}>
                              {reservedDateFormatted ? (
                                <span className={styles.dateText}>{reservedDateFormatted}</span>
                              ) : (
                                <span className={styles.mutedDash}>—</span>
                              )}
                            </td>

                            <td className={styles.cell}>
                              {isReady ? (
                                <span className={`${styles.badge} ${styles.badgeReady}`}>
                                  <span className={styles.badgeDot} aria-hidden="true" />
                                  Đến lượt
                                </span>
                              ) : isWaiting && item.queuePosition ? (
                                <span className={`${styles.badge} ${styles.badgeQueue}`}>
                                  <span className={styles.badgeDot} aria-hidden="true" />
                                  #{item.queuePosition}
                                </span>
                              ) : (
                                <span className={styles.mutedDash}>—</span>
                              )}
                            </td>

                            <td className={styles.cell}>
                              {expiredDateFormatted ? (
                                <span className={styles.dateText}>{expiredDateFormatted}</span>
                              ) : (
                                <span className={styles.mutedDash}>—</span>
                              )}
                            </td>

                            <td className={styles.cell}>
                              <span className={`${styles.badge} ${statusBadge.className}`}>
                                <span className={styles.badgeDot} aria-hidden="true" />
                                {statusBadge.label}
                              </span>
                            </td>

                            <td className={styles.cellAction}>
                              {canCancel ? (
                                <button
                                  type="button"
                                  className={styles.cancelBtn}
                                  disabled={isCancellingThis}
                                  onClick={() => handleCancel(item)}
                                >
                                  {isCancellingThis ? 'Đang hủy...' : 'Hủy đặt trước'}
                                </button>
                              ) : (
                                <span className={styles.mutedDash}>—</span>
                              )}
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className={styles.paginationWrap}>
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={pageSize}
                  pageSizes={[10, 20, 50]}
                  itemLabel="lượt đặt trước"
                  sizeLabel="dòng / trang"
                  onPageChange={(nextPage) => setPage(nextPage)}
                  onPageSizeChange={(nextSize) => {
                    setPageSize(nextSize);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          )}

          <aside className={styles.infoCard} aria-label="Hướng dẫn nhận sách">
            <InfoIcon className={styles.infoIcon} width={20} height={20} />
            <div>
              <h2 className={styles.infoTitle}>Khi sách đến lượt bạn</h2>
              <p className={styles.infoDesc}>
                Mang thẻ thành viên đến quầy thư viện trước hạn nhận. Bạn có thể hủy lượt đặt bất kỳ lúc nào nếu không còn nhu cầu.
              </p>
            </div>
          </aside>
        </>
      )}
    </PageContainer>
  );
}
