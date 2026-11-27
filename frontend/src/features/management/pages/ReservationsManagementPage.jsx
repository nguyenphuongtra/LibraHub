import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmptyState from '../../../components/common/EmptyState';
import ApiError from '../../../components/feedback/ApiError';
import Pagination from '../../../components/common/Pagination';
import { reservationsApi } from '../../reservations/api/reservationsApi';
import { usersApi } from '../../users/api/usersApi';
import styles from './ManagementPages.module.css';

const PAGE_SIZE = 20;
const labels = {
  Waiting: 'Đang chờ',
  ReadyForPickup: 'Chờ nhận sách',
  Fulfilled: 'Đã lập phiếu mượn',
  Cancelled: 'Đã hủy',
  Expired: 'Hết hạn nhận',
};

const date = (value) => value
  ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' })
      .format(new Date(String(value).slice(0, 10) + 'T12:00:00'))
  : '—';

const dateTime = (value) => value
  ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '—';

async function fetchAll(fetchPage, signal) {
  const first = await fetchPage(1, signal);
  const pages = [first];

  for (let pageNumber = 2; pageNumber <= (first.totalPages || 1); pageNumber += 1) {
    pages.push(await fetchPage(pageNumber, signal));
  }

  return pages.flatMap((response) => response.items || []);
}

export default function ReservationsManagementPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const reservations = useQuery({
    queryKey: ['management', 'reservations', 'all-pages'],
    queryFn: ({ signal }) => fetchAll(
      (currentPage, pageSignal) => reservationsApi.getAll(
        { page: currentPage, pageSize: 50 },
        { signal: pageSignal },
      ),
      signal,
    ),
  });

  const members = useQuery({
    queryKey: ['management', 'reservation-members', 'all-pages'],
    queryFn: ({ signal }) => fetchAll(
      (currentPage, pageSignal) => usersApi.getAll(
        { pageNumber: currentPage, pageSize: 100 },
        { signal: pageSignal },
      ),
      signal,
    ),
  });

  const memberById = useMemo(
    () => new Map((members.data || []).map((member) => [member.id, member])),
    [members.data],
  );

  const cancel = useMutation({
    mutationFn: (id) => reservationsApi.cancel(id),
    onSuccess: async () => {
      setError('');
      setNotice('Đã hủy lượt đặt trước, giải phóng bản sao được giữ và cập nhật hàng đợi.');
      await Promise.all([
        client.invalidateQueries({ queryKey: ['management', 'reservations'] }),
        client.invalidateQueries({ queryKey: ['reservations'] }),
        client.invalidateQueries({ queryKey: ['staff-circulation'] }),
      ]);
    },
    onError: (failure) => {
      setError(
        failure.response?.data?.message ||
        'Không thể hủy lượt đặt trước. Lượt có thể đã được lập phiếu hoặc hết hạn.',
      );
    },
  });

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('vi-VN');

    return (reservations.data || [])
      .filter((reservation) => {
        const member = memberById.get(reservation.userId);

        if (status && reservation.status !== status) {
          return false;
        }

        if (!term) {
          return true;
        }

        const searchableValues = [
          reservation.bookTitle,
          reservation.copyCode,
          reservation.bookId,
          member?.fullName,
          member?.userCode,
          member?.email,
          reservation.id,
        ];

        return searchableValues.some((value) =>
          String(value || '').toLocaleLowerCase('vi-VN').includes(term),
        );
      })
      .sort((a, b) => new Date(b.reservationDate) - new Date(a.reservationDate));
  }, [reservations.data, memberById, status, query]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const canCancel = (reservation) =>
    ['Waiting', 'ReadyForPickup'].includes(reservation.status);

  let reservationContent;

  if (reservations.isPending || members.isPending) {
    reservationContent = (
      <div className={styles.loading} role="status">
        Đang tải lượt đặt trước…
      </div>
    );
  } else if (reservations.error) {
    reservationContent = (
      <ApiError error={reservations.error} onRetry={() => reservations.refetch()} />
    );
  } else if (visible.length === 0) {
    reservationContent = (
      <EmptyState
        title="Không có lượt đặt trước phù hợp"
        description="Thay đổi từ khóa hoặc trạng thái để xem các lượt khác."
      />
    );
  } else {
    reservationContent = (
      <>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Sách / bản sao</th>
                <th>Bạn đọc</th>
                <th>Ngày đặt</th>
                <th>Hàng chờ</th>
                <th>Hạn nhận</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((reservation) => {
                const member = memberById.get(reservation.userId);
                const ready = reservation.status === 'ReadyForPickup';

                return (
                  <tr key={reservation.id}>
                    <td>
                      <span className={styles.cellTitle}>
                        {reservation.bookTitle || 'Đầu sách'}
                      </span>
                      <small>
                        {reservation.copyCode
                          ? 'Bản sao ' + reservation.copyCode
                          : 'Mã sách ' + String(reservation.bookId).slice(0, 8).toUpperCase()}
                      </small>
                    </td>
                    <td>
                      <span className={styles.cellTitle}>
                        {member?.fullName || 'Bạn đọc'}
                      </span>
                      <small>
                        {member?.userCode ||
                          member?.email ||
                          String(reservation.userId).slice(0, 8).toUpperCase()}
                      </small>
                    </td>
                    <td>{dateTime(reservation.reservationDate)}</td>
                    <td>{reservation.queuePosition ? '#' + reservation.queuePosition : '—'}</td>
                    <td>
                      {ready
                        ? dateTime(reservation.pickupExpiresAt)
                        : date(reservation.expiredDate)}
                    </td>
                    <td>
                      <span
                        className={
                          styles.badge + ' ' +
                          (ready
                            ? styles.good
                            : reservation.status === 'Waiting'
                              ? styles.warn
                              : '')
                        }
                      >
                        {labels[reservation.status] || reservation.status || '—'}
                      </span>
                    </td>
                    <td>
                      {canCancel(reservation) ? (
                        <button
                          type="button"
                          className={styles.dangerButton}
                          disabled={cancel.isPending}
                          onClick={() => {
                            const confirmed = window.confirm(
                              'Hủy lượt đặt trước này? Bản sao được giữ (nếu có) sẽ được giải phóng và hàng đợi được xử lý lại.',
                            );

                            if (confirmed) {
                              cancel.mutate(reservation.id);
                            }
                          }}
                        >
                          Hủy lượt
                        </button>
                      ) : ready ? (
                        <span className={styles.actionHint}>
                          Lập phiếu tại quầy để hoàn tất
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageCount={pageCount}
          from={(page - 1) * PAGE_SIZE + 1}
          to={Math.min(page * PAGE_SIZE, filtered.length)}
          total={filtered.length}
          pageSize={PAGE_SIZE}
          itemLabel="lượt đặt"
          onPageChange={setPage}
        />
      </>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>DỊCH VỤ BẠN ĐỌC</span>
          <h1>Đặt trước</h1>
          <p>Theo dõi thứ tự hàng chờ, bản sao được giữ và thời hạn đến nhận sách.</p>
        </div>
      </header>

      {notice && (
        <div className={styles.notice} role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      <section className={styles.filters} aria-label="Lọc lượt đặt trước">
        <label className={styles.field + ' ' + styles.search}>
          Tìm bạn đọc hoặc sách
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Tên sách, tên hoặc mã bạn đọc, mã bản sao"
          />
        </label>

        <label className={styles.field}>
          Trạng thái
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {members.error && (
        <ApiError error={members.error} onRetry={() => members.refetch()} />
      )}

      {reservationContent}
    </main>
  );
}
