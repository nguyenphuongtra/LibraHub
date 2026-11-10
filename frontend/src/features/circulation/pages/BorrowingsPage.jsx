import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../../../components/common/PageContainer';
import EmptyState from '../../../components/common/EmptyState';
import ApiError from '../../../components/feedback/ApiError';
import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BookOpenIcon,
  ClockIcon,
  CloseIcon,
} from '../../../components/ui/icons';
import BookCover from '../../catalog/components/BookCover';
import { authorLine } from '../../catalog/utils/bookDisplay';
import { useAuth } from '../../../hooks/useAuth';
import { useMyBorrowings, useRenewBorrowing } from '../hooks/useBorrowings';
import styles from './BorrowingsPage.module.css';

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

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 đ';
  return `${new Intl.NumberFormat('vi-VN').format(num)} đ`;
}

function getStatusBadge(statusKey, stylesObj) {
  switch (statusKey) {
    case 'overdue':
      return { label: 'Quá hạn', className: stylesObj.badgeOverdue };
    case 'returned':
      return { label: 'Đã trả', className: stylesObj.badgeReturned };
    default:
      return { label: 'Đang mượn', className: stylesObj.badgeActive };
  }
}

function getRemainingBadge(statusKey, daysDiff, stylesObj) {
  if (statusKey === 'returned' || typeof daysDiff !== 'number') return null;
  if (statusKey === 'overdue' || daysDiff < 0) {
    const overdueDays = Math.max(1, Math.abs(daysDiff));
    return {
      label: `Quá hạn ${overdueDays} ngày`,
      className: stylesObj.badgeOverdue,
    };
  }
  if (daysDiff === 0) {
    return {
      label: 'Hạn trả hôm nay',
      className: stylesObj.badgeWarning,
    };
  }
  return {
    label: `Còn ${daysDiff} ngày`,
    className: daysDiff <= 7 ? stylesObj.badgeWarning : stylesObj.badgeActive,
  };
}

const FILTER_TABS = [
  { key: 'active', label: 'Đang mượn' },
  { key: 'overdue', label: 'Quá hạn' },
  { key: 'returned', label: 'Đã trả' },
  { key: 'all', label: 'Tất cả' },
];

export default function BorrowingsPage() {
  const { isAuthenticated } = useAuth();
  const {
    borrowings,
    summary,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyBorrowings();
  const renewMutation = useRenewBorrowing();

  const [activeTab, setActiveTab] = useState('all');
  const [expandedOverrides, setExpandedOverrides] = useState({});
  const [renewingTicketId, setRenewingTicketId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const filteredBorrowings = useMemo(() => {
    if (activeTab === 'all') return borrowings;
    return borrowings.filter((b) => b.statusKey === activeTab);
  }, [borrowings, activeTab]);

  const isTicketExpanded = (borrowing) => {
    if (expandedOverrides[borrowing.id] !== undefined) {
      return expandedOverrides[borrowing.id];
    }
    return borrowing.statusKey !== 'returned';
  };

  const toggleTicket = (borrowing) => {
    const current = isTicketExpanded(borrowing);
    setExpandedOverrides((prev) => ({
      ...prev,
      [borrowing.id]: !current,
    }));
  };

  const handleRenew = async (borrowing, detail) => {
    if (!borrowing?.id) return;
    setFeedback(null);
    setRenewingTicketId(borrowing.id);
    try {
      await renewMutation.mutateAsync({
        borrowing,
        bookCopyId: detail?.bookCopyId || null,
      });
      const title = detail?.book?.title || borrowing.code;
      setFeedback({
        type: 'success',
        message: `Đã gửi yêu cầu gia hạn cho "${title}". Vui lòng chờ thủ thư phê duyệt.`,
      });
    } catch (err) {
      const apiMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.message ||
        'Không thể gửi yêu cầu gia hạn lúc này.';
      setFeedback({
        type: 'error',
        message: apiMsg,
      });
    } finally {
      setRenewingTicketId(null);
    }
  };

  const policySummary = summary?.policySummary;
  const maxBooks = policySummary?.maxBooks;
  const remainingQuota =
    typeof maxBooks === 'number'
      ? Math.max(0, maxBooks - summary.activeCopiesCount)
      : null;

  return (
    <PageContainer>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span className={styles.breadcrumbCurrent}>Sách đang mượn</span>
      </nav>

      <header className={styles.header}>
        <h1 className={styles.title}>Sách đang mượn</h1>
        <p className={styles.subtitle}>
          Theo dõi hạn trả, xem chi tiết phiếu mượn và quản lý gia hạn của bạn.
        </p>
      </header>

      {!isAuthenticated ? (
        <EmptyState
          icon={<BookOpenIcon width={28} height={28} />}
          title="Vui lòng đăng nhập để xem sách đang mượn"
          description="Bạn cần đăng nhập tài khoản bạn đọc để tra cứu các phiếu mượn hiện tại, hạn trả và lịch sử mượn trả."
          action={
            <Link to="/login" className={styles.loginBtn}>
              Đăng nhập ngay
            </Link>
          }
        />
      ) : (
        <>
          <section className={styles.kpiGrid} aria-label="Chỉ số mượn sách">
            <article className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Đang mượn</span>
                <BookOpenIcon className={styles.kpiIconBlue} width={18} height={18} />
              </div>
              <div className={styles.kpiValue}>
                {typeof maxBooks === 'number'
                  ? `${summary.activeCopiesCount} / ${maxBooks}`
                  : summary.activeCopiesCount}
              </div>
              <p className={styles.kpiHint}>
                {remainingQuota !== null
                  ? `Bạn có thể mượn thêm ${remainingQuota} cuốn`
                  : `Tổng số bản sao đang mượn hiện tại`}
              </p>
            </article>

            <article className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Sắp đến hạn</span>
                <ClockIcon className={styles.kpiIconBlue} width={18} height={18} />
              </div>
              <div className={styles.kpiValue}>{summary.dueSoonCount}</div>
              <p className={styles.kpiHint}>
                Có {summary.dueSoonCount} cuốn cần trả trong 7 ngày
              </p>
            </article>

            <article className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>Quá hạn</span>
                <AlertCircleIcon className={styles.kpiIconDanger} width={18} height={18} />
              </div>
              <div className={styles.kpiValue}>{summary.overdueCount}</div>
              <p
                className={
                  summary.overdueCount > 0 ? styles.kpiHintDanger : styles.kpiHint
                }
              >
                {summary.overdueCount > 0
                  ? 'Vui lòng hoàn trả để tránh phát sinh phí'
                  : 'Không có bản sao nào quá hạn trả'}
              </p>
            </article>
          </section>

          <section className={styles.policyStrip} aria-label="Chính sách mượn sách">
            {policySummary &&
            (policySummary.membershipName ||
              policySummary.maxBooks ||
              policySummary.maxBorrowDays) ? (
              <span>
                <strong>
                  Gói {policySummary.membershipName || 'Thành viên'}:
                </strong>{' '}
                {policySummary.maxBooks
                  ? `tối đa ${policySummary.maxBooks} cuốn`
                  : 'theo hạn mức thẻ'}
                {policySummary.maxBorrowDays
                  ? `, ${policySummary.maxBorrowDays} ngày`
                  : ''}
                {policySummary.maxRenewals !== null &&
                policySummary.maxRenewals !== undefined
                  ? `, gia hạn ${policySummary.maxRenewals} lần`
                  : ''}
              </span>
            ) : (
              <span>
                <strong>Tổng quan lưu thông:</strong> {summary.tabCounts.all} phiếu mượn (
                {summary.tabCounts.active} đang mượn · {summary.tabCounts.overdue} quá hạn ·{' '}
                {summary.tabCounts.returned} đã trả)
              </span>
            )}
          </section>

          <div className={styles.tabsBar} role="tablist" aria-label="Lọc phiếu mượn">
            {FILTER_TABS.map((tab) => {
              const count = summary.tabCounts[tab.key] ?? 0;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              className={`${styles.feedbackBanner} ${
                feedback.type === 'error'
                  ? styles.feedbackError
                  : styles.feedbackSuccess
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
              title="Không tải được danh sách phiếu mượn"
              onRetry={refetch}
            />
          ) : isLoading ? (
            <div className={styles.skeletonWrap} aria-label="Đang tải dữ liệu">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className={styles.skeletonCard} />
              ))}
            </div>
          ) : filteredBorrowings.length === 0 ? (
            <EmptyState
              icon={<BookOpenIcon width={28} height={28} />}
              title={
                activeTab === 'all'
                  ? 'Bạn chưa có phiếu mượn nào'
                  : 'Không có phiếu mượn ở trạng thái này'
              }
              description="Khi bạn mượn sách tại thư viện, thông tin phiếu mượn, hạn trả và trạng thái từng bản sao sẽ hiển thị tại đây."
              action={
                <Link to="/books" className={styles.loginBtn}>
                  Khám phá danh mục sách
                </Link>
              }
            />
          ) : (
            <>
              <p className={styles.listMeta}>
                {filteredBorrowings.length} phiếu mượn · Mới nhất trước
              </p>

              <div className={styles.ticketList}>
                {filteredBorrowings.map((borrowing) => {
                  const expanded = isTicketExpanded(borrowing);
                  const statusBadge = getStatusBadge(borrowing.statusKey, styles);
                  const remainingBadge = getRemainingBadge(
                    borrowing.statusKey,
                    borrowing.daysDiff,
                    styles,
                  );
                  const borrowDateStr = formatDate(borrowing.borrowDate || borrowing.createdAt);
                  const dueDateStr = formatDate(borrowing.dueDate);
                  const isRenewingThis =
                    renewingTicketId === borrowing.id && renewMutation.isPending;

                  return (
                    <article key={borrowing.id} className={styles.ticketCard}>
                      <div className={styles.ticketHeader}>
                        <div className={styles.ticketCodeCol}>
                          <span className={styles.ticketCode}>{borrowing.code}</span>
                          <span className={styles.librarianText}>
                            Thủ thư: {borrowing.librarianDisplayName}
                          </span>
                        </div>

                        <div className={styles.ticketDatesCol}>
                          <span>
                            Ngày mượn: <strong>{borrowDateStr || '—'}</strong>
                          </span>
                          <span>
                            Hạn trả: <strong>{dueDateStr || '—'}</strong>
                          </span>
                        </div>

                        <div className={styles.ticketActionsCol}>
                          <span className={`${styles.badge} ${statusBadge.className}`}>
                            <span className={styles.badgeDot} aria-hidden="true" />
                            {statusBadge.label}
                          </span>

                          {remainingBadge ? (
                            <span
                              className={`${styles.badge} ${remainingBadge.className}`}
                            >
                              <span className={styles.badgeDot} aria-hidden="true" />
                              {remainingBadge.label}
                            </span>
                          ) : null}

                          <button
                            type="button"
                            className={styles.toggleBtn}
                            onClick={() => toggleTicket(borrowing)}
                            aria-expanded={expanded}
                          >
                            {expanded ? (
                              <>
                                Thu gọn <ArrowUpIcon width={14} height={14} />
                              </>
                            ) : (
                              <>
                                Xem chi tiết <ArrowDownIcon width={14} height={14} />
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {expanded && borrowing.details.length > 0 ? (
                        <div className={styles.detailsList}>
                          {borrowing.details.map((detail) => {
                            const book = detail.book;
                            const bookTitle = book?.title || 'Đầu sách thư viện';
                            const bookAuthor = book
                              ? authorLine(book)
                              : 'Đang cập nhật tác giả';
                            const detailBadge = getStatusBadge(
                              detail.statusKey,
                              styles,
                            );
                            const actualReturnStr = detail.returnDate
                              ? formatDate(detail.returnDate)
                              : 'Chưa trả';
                            const noteContent =
                              detail.returnNote ||
                              detail.conditionOnReturn ||
                              detail.conditionOnBorrow ||
                              borrowing.note ||
                              'Sách còn tốt, không ghi chú thêm.';
                            const canShowRenewArea = detail.statusKey !== 'returned';
                            const isOverdueDetail = detail.statusKey === 'overdue';
                            const isRequested = Boolean(borrowing.isRenewalRequested);
                            const maxRenewalsLabel = isRequested
                              ? 'Đang chờ thủ thư phê duyệt'
                              : policySummary?.maxRenewals !== null &&
                                  policySummary?.maxRenewals !== undefined
                                ? `Tối đa ${policySummary.maxRenewals} lần gia hạn`
                                : 'Gửi yêu cầu để thủ thư phê duyệt';

                            return (
                              <div key={detail.id} className={styles.detailSubcard}>
                                <div className={styles.detailBookCol}>
                                  <Link
                                    to={
                                      detail.bookId
                                        ? `/books/${detail.bookId}`
                                        : '/books'
                                    }
                                    className={styles.coverThumb}
                                  >
                                    <BookCover
                                      title={bookTitle}
                                      coverUrl={book?.coverImageUrl}
                                      seed={detail.bookId || detail.id}
                                    />
                                  </Link>
                                  <div className={styles.bookInfo}>
                                    <Link
                                      to={
                                        detail.bookId
                                          ? `/books/${detail.bookId}`
                                          : '/books'
                                      }
                                      className={styles.bookTitle}
                                    >
                                      {bookTitle}
                                    </Link>
                                    <span className={styles.bookAuthor}>
                                      {bookAuthor}
                                    </span>
                                    <span className={styles.copyCode}>
                                      Mã bản sao: {detail.copyCode || '—'}
                                    </span>
                                  </div>
                                </div>

                                <div className={styles.detailStatusCol}>
                                  <span className={styles.actualReturnText}>
                                    Ngày trả thực tế: <strong>{actualReturnStr}</strong>
                                  </span>
                                  <span
                                    className={`${styles.badge} ${detailBadge.className}`}
                                  >
                                    <span
                                      className={styles.badgeDot}
                                      aria-hidden="true"
                                    />
                                    {detailBadge.label}
                                  </span>
                                  <p className={styles.noteText}>
                                    Ghi chú: {noteContent}
                                  </p>
                                  {detail.fine ? (
                                    <Link to="/fines" className={styles.fineLink}>
                                      Xem khoản phạt:{' '}
                                      {formatCurrency(
                                        detail.fine.outstandingAmount ??
                                          detail.fine.amount,
                                      )}{' '}
                                      <ArrowRightIcon width={14} height={14} />
                                    </Link>
                                  ) : null}
                                </div>

                                {canShowRenewArea ? (
                                  <div className={styles.detailActionCol}>
                                    <button
                                      type="button"
                                      className={styles.renewBtn}
                                      disabled={
                                        isOverdueDetail ||
                                        isRequested ||
                                        isRenewingThis
                                      }
                                      onClick={() => handleRenew(borrowing, detail)}
                                    >
                                      {isRenewingThis
                                        ? 'Đang gửi...'
                                        : isRequested
                                          ? 'Đã gửi yêu cầu'
                                          : 'Gia hạn'}
                                    </button>
                                    <span className={styles.renewMeta}>
                                      {maxRenewalsLabel}
                                    </span>
                                    {isOverdueDetail ? (
                                      <span className={styles.renewDarkPill}>
                                        Không thể gia hạn khi quá hạn
                                      </span>
                                    ) : null}
                                  </div>
                                ) : (
                                  <div className={styles.detailActionCol} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </PageContainer>
  );
}
