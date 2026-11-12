import { Link, useLocation } from 'react-router-dom';
import ApiError from '../../../components/feedback/ApiError';
import { copyConditionLabel, copyStatusBadge, summarizeCopies } from '../utils/bookDetail';
import styles from './CopiesPanel.module.css';

const TONES = {
  ok: styles.ok,
  info: styles.info,
  warn: styles.warn,
  danger: styles.danger,
  orange: styles.orange,
  muted: styles.muted,
};

export default function CopiesPanel({
  copiesQuery,
  isAuthenticated,
  locations,
  reservation,
  reserving,
  reserveError,
  onReserve,
}) {
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <section className={styles.panel} aria-labelledby="copies-heading">
        <div className={styles.header}>
          <h2 id="copies-heading" className={styles.headingPlain}>Tình trạng bản sao</h2>
        </div>
        <p className={styles.guest}>
          <Link to="/login" state={{ from: `${location.pathname}${location.search}` }}>Đăng nhập</Link> để xem số bản sẵn sàng, tình trạng từng bản và đặt trước sách.
        </p>
      </section>
    );
  }

  if (copiesQuery.isPending) {
    return (
      <section className={styles.panel} aria-busy="true">
        <p className={styles.sub}>Đang tải tình trạng bản sao…</p>
      </section>
    );
  }

  if (copiesQuery.error) {
    return (
      <section className={styles.panel}>
        <ApiError error={copiesQuery.error} onRetry={() => copiesQuery.refetch()} />
      </section>
    );
  }

  const copies = copiesQuery.data;
  const { total, available, availableCopies } = summarizeCopies(copies);
  const showLocation = Boolean(locations);
  const shelf = showLocation ? locations.get(availableCopies[0]?.locationId) : null;
  const position = reservation?.queuePosition;

  return (
    <section className={styles.panel} aria-labelledby="copies-heading">
      <div className={styles.header}>
        <h2 id="copies-heading" className={`${styles.heading} ${available > 0 ? styles.good : styles.bad}`}>
          {available}/{total} bản sẵn sàng
        </h2>
        <p className={styles.sub}>Cập nhật trạng thái theo từng bản sao</p>
      </div>

      {total === 0 && <p className={styles.guest}>Cuốn sách này chưa có bản sao nào trong kho.</p>}

      {total > 0 && available > 0 && (
        <div className={`${styles.notice} ${styles.noticeOk}`}>
          <strong>Đến thư viện để mượn</strong>
          <p>
            {shelf ? `Vị trí kệ: ${shelf} · ` : ''}Mang thẻ thành viên đến quầy để hoàn tất thủ tục.
          </p>
        </div>
      )}

      {total > 0 && available === 0 && (
        <div className={`${styles.notice} ${styles.noticeWait}`}>
          <div>
            <strong>Hiện chưa có bản sẵn sàng</strong>
            <p>
              {reservation
                ? position
                  ? `Bạn đang ở vị trí số ${position} trong hàng đợi.`
                  : 'Bạn đã đặt trước cuốn sách này.'
                : 'Đặt trước để được xếp vào hàng đợi khi có bản được trả về.'}
            </p>
          </div>
          <button
            type="button"
            className={styles.reserve}
            onClick={onReserve}
            disabled={Boolean(reservation) || reserving}
          >
            {reservation ? 'Đã đặt trước' : reserving ? 'Đang đặt…' : 'Đặt trước'}
          </button>
        </div>
      )}
      <ApiError error={reserveError} />

      {total > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={styles.caption}>Danh sách bản sao của sách</caption>
            <thead>
              <tr>
                <th scope="col">Mã bản sao</th>
                {showLocation && <th scope="col">Vị trí kệ</th>}
                <th scope="col">Tình trạng sách</th>
                <th scope="col">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {copies.map((copy) => {
                const badge = copyStatusBadge(copy);
                return (
                  <tr key={copy.id}>
                    <td>{copy.copyCode || '—'}</td>
                    {showLocation && <td>{locations.get(copy.locationId) ?? '—'}</td>}
                    <td>{copyConditionLabel(copy)}</td>
                    <td>
                      <span className={`${styles.badge} ${TONES[badge.tone]}`}>{badge.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
