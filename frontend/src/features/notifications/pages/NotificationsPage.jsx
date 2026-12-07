import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../../../components/common/PageContainer';
import Pagination from '../../../components/common/Pagination';
import ApiError from '../../../components/feedback/ApiError';
import Toast from '../../../components/feedback/Toast';
import {
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  DeleteIcon,
  EditIcon,
  PlusIcon,
} from '../../../components/ui/icons';
import { useAuth } from '../../../hooks/useAuth';
import { getApiError } from '../../../utils/getApiError';
import NotificationFormDialog from '../components/NotificationFormDialog';
import {
  useCreateNotification,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useNotificationSummary,
  useUpdateNotification,
} from '../hooks/useNotifications';
import {
  formatNotificationDate,
  formatRelativeTime,
  getNotificationTypeMeta,
} from '../utils/notificationDisplay';
import styles from './NotificationsPage.module.css';

const FILTER_TABS = [
  { id: 'all', label: 'Tất cả', isRead: undefined },
  { id: 'unread', label: 'Chưa đọc', isRead: false },
  { id: 'read', label: 'Đã đọc', isRead: true },
];

const PAGE_SIZES = [10, 20, 50];

function BellGraphic({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export default function NotificationsPage() {
  const { user, isAuthenticated } = useAuth();
  const isStaff = user?.role === 'Admin' || user?.role === 'Librarian';

  const [scope, setScope] = useState('mine'); // 'mine' | 'all' (staff only)
  const [filterTab, setFilterTab] = useState('all');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedItem, setSelectedItem] = useState(null);
  const [formModal, setFormModal] = useState(null); // { mode: 'create' | 'edit', item?: Notification }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const activeUserId = isStaff && scope === 'all' ? undefined : user?.id;
  const activeTab = FILTER_TABS.find((tab) => tab.id === filterTab) ?? FILTER_TABS[0];

  const listQuery = useNotifications({
    userId: activeUserId,
    isRead: activeTab.isRead,
    pageNumber,
    pageSize,
    enabled: isAuthenticated && Boolean(user?.id),
  });

  const summary = useNotificationSummary({
    userId: activeUserId,
    enabled: isAuthenticated && Boolean(user?.id),
  });

  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const createNotification = useCreateNotification();
  const updateNotification = useUpdateNotification();
  const deleteNotification = useDeleteNotification();

  const items = listQuery.data?.items ?? [];
  const totalCount = listQuery.data?.totalCount ?? 0;
  const totalPages = listQuery.data?.totalPages ?? 0;
  const currentPage = listQuery.data?.pageNumber ?? pageNumber;
  const from = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalCount);

  useEffect(() => {
    if (!selectedItem) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedItem(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);

  useEffect(() => {
    if (!deleteTarget) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !deleteNotification.isPending) setDeleteTarget(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleteNotification.isPending]);

  function handleScopeChange(nextScope) {
    setScope(nextScope);
    setPageNumber(1);
  }

  function handleFilterChange(nextTab) {
    setFilterTab(nextTab);
    setPageNumber(1);
  }

  function handlePageSizeChange(nextSize) {
    setPageSize(nextSize);
    setPageNumber(1);
  }

  async function handleMarkAsRead(item, { silent = false } = {}) {
    if (!item || item.isRead || markRead.isPending) return;
    try {
      const updated = await markRead.mutateAsync(item.id);
      if (selectedItem?.id === item.id) {
        setSelectedItem(updated);
      }
      if (!silent) {
        showToast('success', 'Đã đánh dấu thông báo là đã đọc.');
      }
    } catch (error) {
      showToast('error', getApiError(error).message);
    }
  }

  function handleOpenDetail(item) {
    setSelectedItem(item);
    if (!item.isRead && item.userId === user?.id) {
      void handleMarkAsRead(item, { silent: true });
    }
  }

  async function handleMarkAllAsRead() {
    if (!user?.id || markAllRead.isPending || summary.unread === 0) return;
    try {
      const result = await markAllRead.mutateAsync(user.id);
      const count = result?.updated ?? 0;
      showToast(
        'success',
        count > 0
          ? `Đã đánh dấu ${count} thông báo là đã đọc.`
          : 'Tất cả thông báo của bạn đều đã được đọc.',
      );
    } catch (error) {
      showToast('error', getApiError(error).message);
    }
  }

  async function handleFormSubmit(payload) {
    try {
      if (formModal?.mode === 'edit' && formModal.item) {
        const updated = await updateNotification.mutateAsync({ id: formModal.item.id, payload });
        if (selectedItem?.id === updated.id) {
          setSelectedItem(updated);
        }
        setFormModal(null);
        showToast('success', 'Đã cập nhật thông báo.');
      } else {
        await createNotification.mutateAsync(payload);
        setFormModal(null);
        setPageNumber(1);
        showToast('success', 'Đã gửi thông báo thành công.');
      }
    } catch {
      // Lỗi hiển thị trực tiếp trong hộp thoại qua ApiError.
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleteNotification.isPending) return;
    try {
      await deleteNotification.mutateAsync(deleteTarget.id);
      if (selectedItem?.id === deleteTarget.id) {
        setSelectedItem(null);
      }
      setDeleteTarget(null);
      showToast('success', 'Đã xóa thông báo.');
    } catch {
      // Giữ hộp thoại mở để hiển thị lỗi backend.
    }
  }

  if (!isAuthenticated) {
    return (
      <PageContainer className={styles.page}>
        <section className={styles.accessCard}>
          <span className={styles.accessIcon}>
            <BellGraphic size={26} />
          </span>
          <p className={styles.eyebrow}>LIBRAHUB · HỘP THƯ THÔNG BÁO</p>
          <h1>Thông báo của bạn</h1>
          <p>
            Đăng nhập để theo dõi thông báo sách đặt trước sẵn sàng, kết quả gia hạn, hạn trả sách
            và các cập nhật quan trọng từ thư viện.
          </p>
          <Link className={styles.primaryLink} to="/login" state={{ from: '/notifications' }}>
            Đăng nhập
          </Link>
        </section>
      </PageContainer>
    );
  }

  const showMarkAllButton = !(isStaff && scope === 'all');

  return (
    <PageContainer className={styles.page}>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>LIBRAHUB · HỘP THƯ THÔNG BÁO</p>
          <h1>Thông báo</h1>
          <p>
            {isStaff && scope === 'all'
              ? 'Quản lý toàn bộ thông báo gửi tới người dùng trong hệ thống thư viện.'
              : 'Cập nhật trạng thái đặt trước, yêu cầu gia hạn, hạn trả sách và thông báo từ thư viện.'}
          </p>
        </div>

        <div className={styles.headerActions}>
          {showMarkAllButton && (
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={markAllRead.isPending || summary.isPending || summary.unread === 0}
              onClick={handleMarkAllAsRead}
            >
              <CheckIcon size={15} />
              <span>{markAllRead.isPending ? 'Đang xử lý…' : 'Đánh dấu tất cả đã đọc'}</span>
            </button>
          )}
          {isStaff && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => {
                createNotification.reset();
                setFormModal({ mode: 'create' });
              }}
            >
              <PlusIcon size={15} />
              <span>Gửi thông báo</span>
            </button>
          )}
        </div>
      </header>

      <section className={styles.summary} aria-label="Tổng quan thông báo" aria-busy={summary.isPending}>
        <article className={styles.summaryCard}>
          <span className={styles.summaryIcon}>
            <BellGraphic size={20} />
          </span>
          <div>
            <small>Tổng thông báo</small>
            <strong>{summary.isPending ? '—' : summary.total}</strong>
            <span>{isStaff && scope === 'all' ? 'Trên toàn hệ thống' : 'Trong hộp thư của bạn'}</span>
          </div>
        </article>

        <article
          className={`${styles.summaryCard} ${summary.unread > 0 ? styles.summaryHighlight : ''}`}
        >
          <span className={`${styles.summaryIcon} ${styles.summaryIconUnread}`}>!</span>
          <div>
            <small>Chưa đọc</small>
            <strong>{summary.isPending ? '—' : summary.unread}</strong>
            <span>
              {summary.isPending
                ? 'Đang kiểm tra…'
                : summary.unread > 0
                  ? 'Cần bạn xem qua'
                  : 'Bạn đã đọc hết thông báo'}
            </span>
          </div>
        </article>

        <article className={styles.summaryCard}>
          <span className={`${styles.summaryIcon} ${styles.summaryIconRead}`}>
            <CheckIcon size={20} />
          </span>
          <div>
            <small>Đã đọc</small>
            <strong>{summary.isPending ? '—' : summary.read}</strong>
            <span>Đã xác nhận đã xem</span>
          </div>
        </article>
      </section>

      <section className={styles.panel} aria-labelledby="notification-list-heading">
        <div className={styles.panelTop}>
          <div>
            <p className={styles.eyebrow}>
              {isStaff && scope === 'all' ? 'QUẢN TRỊ THÔNG BÁO' : 'DANH SÁCH THÔNG BÁO'}
            </p>
            <h2 id="notification-list-heading">
              {isStaff && scope === 'all' ? 'Tất cả thông báo hệ thống' : 'Hộp thư của bạn'}
            </h2>
          </div>

          <div className={styles.panelControls}>
            {isStaff && (
              <div className={styles.scopeSwitch} role="group" aria-label="Phạm vi hiển thị">
                <button
                  type="button"
                  className={scope === 'mine' ? styles.scopeActive : styles.scopeButton}
                  onClick={() => handleScopeChange('mine')}
                >
                  Của tôi
                </button>
                <button
                  type="button"
                  className={scope === 'all' ? styles.scopeActive : styles.scopeButton}
                  onClick={() => handleScopeChange('all')}
                >
                  Tất cả người dùng
                </button>
              </div>
            )}
            <span className={styles.count}>
              {listQuery.isPending ? 'Đang tải…' : `${totalCount} thông báo`}
            </span>
          </div>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Lọc trạng thái đọc">
          {FILTER_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? summary.total
                : tab.id === 'unread'
                  ? summary.unread
                  : summary.read;
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`notification-tab-${tab.id}`}
                aria-selected={active}
                aria-controls="notification-list-panel"
                className={active ? styles.tabActive : styles.tab}
                onClick={() => handleFilterChange(tab.id)}
              >
                <span>{tab.label}</span>
                {!summary.isPending && (
                  <span className={active ? styles.tabCountActive : styles.tabCount}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {listQuery.error && (
          <div className={styles.errorWrap}>
            <ApiError error={listQuery.error} onRetry={() => listQuery.refetch()} />
          </div>
        )}

        {listQuery.isPending && (
          <div className={styles.skeletonList} role="status" aria-label="Đang tải thông báo">
            {[0, 1, 2, 3].map((index) => (
              <div className={styles.skeletonCard} key={index}>
                <span className={styles.skeletonDot} />
                <div className={styles.skeletonBody}>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ))}
          </div>
        )}

        {!listQuery.isPending && !listQuery.error && items.length === 0 && (
          <div className={styles.empty} role="status">
            <span className={styles.emptyIcon}>
              <BellGraphic size={24} />
            </span>
            <h3>
              {filterTab === 'unread'
                ? 'Không có thông báo chưa đọc'
                : filterTab === 'read'
                  ? 'Chưa có thông báo nào đã đọc'
                  : 'Chưa có thông báo nào'}
            </h3>
            <p>
              {filterTab === 'unread'
                ? 'Tuyệt vời! Bạn đã xem hết tất cả các thông báo hiện có.'
                : 'Khi có cập nhật về sách đặt trước, yêu cầu gia hạn hoặc hạn trả sách, hệ thống sẽ thông báo tại đây.'}
            </p>
            {filterTab !== 'all' ? (
              <button
                type="button"
                className={styles.textButton}
                onClick={() => handleFilterChange('all')}
              >
                Xem tất cả thông báo
              </button>
            ) : (
              <Link className={styles.textLink} to="/books">
                Khám phá danh mục sách →
              </Link>
            )}
          </div>
        )}

        {!listQuery.isPending && !listQuery.error && items.length > 0 && (
          <div
            id="notification-list-panel"
            role="tabpanel"
            aria-labelledby={`notification-tab-${filterTab}`}
            className={`${styles.list} ${listQuery.isFetching ? styles.listFetching : ''}`}
          >
            {items.map((item) => {
              const meta = getNotificationTypeMeta(item.type);
              const unread = !item.isRead;
              return (
                <article
                  key={item.id}
                  className={`${styles.card} ${unread ? styles.cardUnread : ''}`}
                >
                  <div className={styles.cardMain} onClick={() => handleOpenDetail(item)}>
                    <div className={styles.cardMetaRow}>
                      <div className={styles.badges}>
                        {unread && (
                          <span className={styles.unreadDot} aria-label="Chưa đọc" title="Chưa đọc" />
                        )}
                        <span className={`${styles.typeBadge} ${styles[`tone_${meta.tone}`]}`}>
                          {meta.label}
                        </span>
                        {isStaff && scope === 'all' && item.userFullName && (
                          <span className={styles.recipientBadge}>Tới: {item.userFullName}</span>
                        )}
                      </div>
                      <time
                        className={styles.time}
                        dateTime={item.createdAt}
                        title={formatNotificationDate(item.createdAt)}
                      >
                        {formatRelativeTime(item.createdAt)}
                      </time>
                    </div>

                    <h3 className={styles.cardTitle}>
                      <button
                        type="button"
                        className={styles.titleButton}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleOpenDetail(item);
                        }}
                      >
                        {item.title}
                      </button>
                    </h3>
                    <p className={styles.cardContent}>{item.content}</p>
                  </div>

                  <div className={styles.cardFooter}>
                    <div className={styles.cardFooterLeft}>
                      {meta.actionTo && (
                        <Link className={styles.actionLink} to={meta.actionTo}>
                          <span>{meta.actionLabel}</span>
                          <ArrowUpRightIcon size={14} />
                        </Link>
                      )}
                      {unread && (
                        <button
                          type="button"
                          className={styles.markReadButton}
                          disabled={markRead.isPending}
                          onClick={() => handleMarkAsRead(item)}
                        >
                          <CheckIcon size={14} />
                          <span>Đánh dấu đã đọc</span>
                        </button>
                      )}
                    </div>

                    {isStaff && (
                      <div className={styles.staffActions}>
                        <button
                          type="button"
                          className={styles.iconActionButton}
                          title="Chỉnh sửa thông báo"
                          aria-label={`Chỉnh sửa thông báo ${item.title}`}
                          onClick={() => {
                            updateNotification.reset();
                            setFormModal({ mode: 'edit', item });
                          }}
                        >
                          <EditIcon size={15} />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          className={`${styles.iconActionButton} ${styles.deleteAction}`}
                          title="Xóa thông báo"
                          aria-label={`Xóa thông báo ${item.title}`}
                          onClick={() => {
                            deleteNotification.reset();
                            setDeleteTarget(item);
                          }}
                        >
                          <DeleteIcon size={15} />
                          <span>Xóa</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!listQuery.isPending && !listQuery.error && totalCount > 0 && (
          <div className={styles.paginationWrap}>
            <Pagination
              page={currentPage}
              pageCount={totalPages}
              from={from}
              to={to}
              total={totalCount}
              pageSize={pageSize}
              pageSizes={PAGE_SIZES}
              itemLabel="thông báo"
              sizeLabel="thông báo / trang"
              onPageChange={setPageNumber}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        )}
      </section>

      {selectedItem && (
        <div
          className={styles.dialogBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedItem(null);
          }}
        >
          <section
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-detail-heading"
          >
            {(() => {
              const meta = getNotificationTypeMeta(selectedItem.type);
              return (
                <>
                  <div className={styles.dialogHeader}>
                    <div className={styles.badges}>
                      <span className={`${styles.typeBadge} ${styles[`tone_${meta.tone}`]}`}>
                        {meta.label}
                      </span>
                      <span
                        className={
                          selectedItem.isRead ? styles.readStatusPill : styles.unreadStatusPill
                        }
                      >
                        {selectedItem.isRead ? 'Đã đọc' : 'Chưa đọc'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={styles.iconCloseButton}
                      onClick={() => setSelectedItem(null)}
                      aria-label="Đóng chi tiết"
                    >
                      <CloseIcon size={18} />
                    </button>
                  </div>

                  <h2 id="notification-detail-heading" className={styles.detailTitle}>
                    {selectedItem.title}
                  </h2>

                  <div className={styles.detailMeta}>
                    <span>Thời gian: {formatNotificationDate(selectedItem.createdAt)}</span>
                    {selectedItem.userFullName && (
                      <span>Người nhận: {selectedItem.userFullName}</span>
                    )}
                  </div>

                  <div className={styles.detailContent}>{selectedItem.content}</div>

                  <div className={styles.dialogActions}>
                    {!selectedItem.isRead && (
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        disabled={markRead.isPending}
                        onClick={() => handleMarkAsRead(selectedItem)}
                      >
                        <CheckIcon size={15} />
                        <span>Đánh dấu đã đọc</span>
                      </button>
                    )}
                    {meta.actionTo && (
                      <Link
                        className={styles.primaryLink}
                        to={meta.actionTo}
                        onClick={() => setSelectedItem(null)}
                      >
                        <span>{meta.actionLabel}</span>
                        <ArrowUpRightIcon size={15} />
                      </Link>
                    )}
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => setSelectedItem(null)}
                    >
                      Đóng
                    </button>
                  </div>
                </>
              );
            })()}
          </section>
        </div>
      )}

      {formModal && (
        <NotificationFormDialog
          mode={formModal.mode}
          initialValue={formModal.item}
          isPending={
            formModal.mode === 'edit' ? updateNotification.isPending : createNotification.isPending
          }
          error={formModal.mode === 'edit' ? updateNotification.error : createNotification.error}
          onClose={() => setFormModal(null)}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleteTarget && (
        <div
          className={styles.dialogBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleteNotification.isPending) {
              setDeleteTarget(null);
            }
          }}
        >
          <section
            className={styles.dialog}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-notification-heading"
            aria-describedby="delete-notification-desc"
          >
            <p className={styles.eyebrow}>XÁC NHẬN XÓA</p>
            <h2 id="delete-notification-heading">Xóa thông báo này?</h2>
            <p id="delete-notification-desc" className={styles.deleteDesc}>
              Bạn sắp xóa thông báo “{deleteTarget.title}”. Thông báo sẽ không còn hiển thị với
              người nhận.
            </p>
            {deleteNotification.error && <ApiError error={deleteNotification.error} />}
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={deleteNotification.isPending}
                onClick={() => setDeleteTarget(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                disabled={deleteNotification.isPending}
                onClick={handleConfirmDelete}
              >
                {deleteNotification.isPending ? 'Đang xóa…' : 'Xác nhận xóa'}
              </button>
            </div>
          </section>
        </div>
      )}
    </PageContainer>
  );
}
