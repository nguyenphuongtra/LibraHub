import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDownIcon, CloseIcon } from '../../../components/ui/icons';
import a11y from '../../../components/ui/a11y.module.css';
import { RATING_OPTIONS, STOCK_OPTIONS } from '../utils/catalogQuery';
import { formatRating } from '../utils/text';
import AuthorFilter from './AuthorFilter';
import FilterCheckbox from './FilterCheckbox';
import FilterSection from './FilterSection';
import YearRangeSlider from './YearRangeSlider';
import styles from './BookFilter.module.css';

const SECTION_IDS = ['categories', 'authors', 'publisher', 'year', 'languages', 'stock', 'rating'];

function toggleValue(list, value, checked) {
  return checked ? [...list, value] : list.filter((item) => item !== value);
}

function FilterSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      {[70, 90, 60, 80, 50, 75, 65, 85].map((width, index) => (
        <span key={index} style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

/**
 * Cột bộ lọc. Mọi nhóm (thể loại, tác giả, nhà xuất bản, ngôn ngữ, khoảng năm…)
 * được dựng từ dữ liệu thật trong `facets`, không có lựa chọn nào viết cứng.
 */
export default function BookFilter({
  facets,
  filters,
  capabilities,
  isGuest,
  loading,
  open,
  onClose,
  onChange,
  onReset,
}) {
  const location = useLocation();
  const [closed, setClosed] = useState(() => new Set());
  const closeButton = useRef(null);

  // Ngăn kéo trên màn hình nhỏ: Esc để đóng, khóa cuộn nền, đưa focus vào nút đóng.
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  const allClosed = SECTION_IDS.every((id) => closed.has(id));
  const isOpen = (id) => !closed.has(id);
  function toggleSection(id) {
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setClosed(allClosed ? new Set() : new Set(SECTION_IDS));
  }

  const { yearBounds } = facets;
  const showYear = yearBounds && yearBounds.max > yearBounds.min;
  const loginState = { from: `${location.pathname}${location.search}` };

  return (
    <>
      {open && <div className={styles.overlay} onClick={onClose} aria-hidden="true" />}
      <aside
        className={open ? `${styles.panel} ${styles.panelOpen}` : styles.panel}
        aria-label="Bộ lọc sách"
      >
        <div className={styles.head}>
          <h2 className={styles.title}>Bộ lọc</h2>
          <button ref={closeButton} type="button" className={styles.close} onClick={onClose} aria-label="Đóng bộ lọc">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className={styles.quick}>
          <button type="button" className={styles.link} onClick={toggleAll}>
            {allClosed ? 'Mở rộng tất cả' : 'Thu gọn tất cả'}
          </button>
          <button type="button" className={styles.link} onClick={onReset}>Đặt lại</button>
        </div>

        {loading ? (
          <FilterSkeleton />
        ) : (
          <>
            {(
              <FilterSection id="categories" title="Thể loại" open={isOpen('categories')} onToggle={toggleSection}>
                {facets.categories.length === 0 ? (
                  <p className={styles.hint}>Chưa có dữ liệu.</p>
                ) : (
                <div className={styles.list}>
                  {facets.categories.map((category) => {
                    const checked = filters.categories.includes(category.id);
                    return (
                      <FilterCheckbox
                        key={category.id}
                        label={category.name}
                        count={category.count}
                        checked={checked}
                        disabled={category.count === 0 && !checked}
                        onChange={(next) => onChange({ categories: toggleValue(filters.categories, category.id, next) })}
                      />
                    );
                  })}
                </div>
                )}
              </FilterSection>
            )}

            {(
              <FilterSection id="authors" title="Tác giả" open={isOpen('authors')} onToggle={toggleSection}>
                {capabilities.hasAuthors && facets.authors.length > 0 ? (
                  <AuthorFilter
                    authors={facets.authors}
                    selected={filters.authors}
                    onChange={(authors) => onChange({ authors })}
                  />
                ) : (
                  <p className={styles.hint}>Chưa có dữ liệu.</p>
                )}
              </FilterSection>
            )}

            {(
              <FilterSection id="publisher" title="Nhà xuất bản" open={isOpen('publisher')} onToggle={toggleSection}>
                {facets.publishers.length === 0 ? (
                  <p className={styles.hint}>Chưa có dữ liệu.</p>
                ) : (
                <div className={styles.selectWrap}>
                  <label className={a11y.srOnly} htmlFor="catalog-publisher">Nhà xuất bản</label>
                  <select
                    id="catalog-publisher"
                    className={styles.select}
                    value={filters.publisher}
                    onChange={(event) => onChange({ publisher: event.target.value })}
                  >
                    <option value="">Tất cả nhà xuất bản</option>
                    {facets.publishers.map((publisher) => (
                      <option
                        key={publisher.id}
                        value={publisher.id}
                        disabled={publisher.count === 0 && filters.publisher !== publisher.id}
                      >
                        {publisher.name} ({publisher.count})
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon size={14} className={styles.selectChevron} />
                </div>
                )}
              </FilterSection>
            )}

            {(
              <FilterSection id="year" title="Năm xuất bản" open={isOpen('year')} onToggle={toggleSection}>
                {showYear ? (
                  <YearRangeSlider
                    min={yearBounds.min}
                    max={yearBounds.max}
                    from={filters.yearFrom}
                    to={filters.yearTo}
                    onCommit={(yearFrom, yearTo) => onChange({ yearFrom, yearTo })}
                  />
                ) : (
                  <p className={styles.hint}>Chưa có dữ liệu.</p>
                )}
              </FilterSection>
            )}

            {(
              <FilterSection id="languages" title="Ngôn ngữ" open={isOpen('languages')} onToggle={toggleSection}>
                {facets.languages.length === 0 ? (
                  <p className={styles.hint}>Chưa có dữ liệu.</p>
                ) : (
                <div className={styles.list}>
                  {facets.languages.map((language) => {
                    const checked = filters.languages.includes(language.id);
                    return (
                      <FilterCheckbox
                        key={language.id}
                        label={language.name}
                        count={language.count}
                        checked={checked}
                        disabled={language.count === 0 && !checked}
                        onChange={(next) => onChange({ languages: toggleValue(filters.languages, language.id, next) })}
                      />
                    );
                  })}
                </div>
                )}
              </FilterSection>
            )}

            <FilterSection id="stock" title="Tình trạng" open={isOpen('stock')} onToggle={toggleSection}>
              {capabilities.hasStock ? (
                <div className={styles.list}>
                  {STOCK_OPTIONS.map((option) => {
                    const checked = filters.stock.includes(option.value);
                    const count = option.value === 'available' ? facets.stock.available : facets.stock.out;
                    return (
                      <FilterCheckbox
                        key={option.value}
                        label={option.label}
                        count={count}
                        checked={checked}
                        disabled={count === 0 && !checked}
                        onChange={(next) => onChange({ stock: toggleValue(filters.stock, option.value, next) })}
                      />
                    );
                  })}
                </div>
              ) : (
                <p className={styles.hint}>
                  {isGuest ? (
                    <>
                      <Link to="/login" state={loginState}>Đăng nhập</Link> để xem sách còn hay hết và lọc theo tình trạng.
                    </>
                  ) : (
                    'Chưa tải được số bản sao hiện có.'
                  )}
                </p>
              )}
            </FilterSection>

            {(
              <FilterSection id="rating" title="Đánh giá tối thiểu" open={isOpen('rating')} onToggle={toggleSection}>
                <div className={styles.selectWrap}>
                  <label className={a11y.srOnly} htmlFor="catalog-rating">Đánh giá tối thiểu</label>
                  <select
                    id="catalog-rating"
                    className={styles.select}
                    value={filters.minRating ?? ''}
                    onChange={(event) => onChange({ minRating: event.target.value ? Number(event.target.value) : null })}
                  >
                    <option value="">Tất cả đánh giá</option>
                    {RATING_OPTIONS.map((rating) => (
                      <option key={rating} value={rating}>★ {formatRating(rating)} trở lên</option>
                    ))}
                  </select>
                  <ChevronDownIcon size={14} className={styles.selectChevron} />
                </div>
              </FilterSection>
            )}
          </>
        )}

        <div className={styles.footer}>
          <button type="button" className={styles.apply} onClick={onClose}>Xem kết quả</button>
        </div>
      </aside>
    </>
  );
}
