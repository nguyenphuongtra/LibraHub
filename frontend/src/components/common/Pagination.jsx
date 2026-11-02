import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from '../ui/icons';
import a11y from '../ui/a11y.module.css';
import styles from './Pagination.module.css';

// 1 2 3 … 11 — luôn có trang đầu, trang cuối và các trang quanh trang hiện tại.
function pageItems(page, pageCount) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const items = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((value) => items.add(value));
  if (page >= pageCount - 2) [pageCount - 3, pageCount - 2, pageCount - 1].forEach((value) => items.add(value));
  const sorted = [...items].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
  return sorted.flatMap((value, index) => (index > 0 && value - sorted[index - 1] > 1 ? ['gap', value] : [value]));
}

export default function Pagination({
  page,
  pageCount,
  from,
  to,
  total,
  pageSize,
  pageSizes,
  itemLabel = 'cuốn sách',
  sizeLabel = 'sách / trang',
  onPageChange,
  onPageSizeChange,
}) {
  if (total === 0) return null;
  const items = pageItems(page, pageCount);
  return (
    <div className={styles.bar}>
      <p className={styles.summary}>
        Hiển thị {from}–{to} trong {total} {itemLabel}
      </p>
      <div className={styles.controls}>
        {pageSizes && onPageSizeChange && (
          <div className={styles.sizeField}>
            <label htmlFor="lh-page-size" className={a11y.srOnly}>Số mục mỗi trang</label>
            <select
              id="lh-page-size"
              className={styles.select}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>{size} {sizeLabel}</option>
              ))}
            </select>
            <ChevronDownIcon size={14} className={styles.chevron} />
          </div>
        )}
        {pageCount > 1 && (
          <nav className={styles.pages} aria-label="Phân trang">
            <button
              type="button"
              className={styles.page}
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Trang trước"
            >
              <ChevronLeftIcon size={16} />
            </button>
            {items.map((item, index) =>
              item === 'gap' ? (
                <span key={`gap-${index}`} className={styles.gap} aria-hidden="true">…</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={item === page ? `${styles.page} ${styles.current}` : styles.page}
                  onClick={() => onPageChange(item)}
                  aria-label={`Trang ${item}`}
                  aria-current={item === page ? 'page' : undefined}
                >
                  {item}
                </button>
              ),
            )}
            <button
              type="button"
              className={styles.page}
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pageCount}
              aria-label="Trang sau"
            >
              <ChevronRightIcon size={16} />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
