import { ChevronDownIcon, FilterIcon, GridIcon, ListIcon } from '../../../components/ui/icons';
import styles from './ResultsToolbar.module.css';

export default function ResultsToolbar({
  total,
  loading,
  sort,
  sortOptions,
  view,
  activeFilterCount,
  onSortChange,
  onViewChange,
  onOpenFilters,
}) {
  return (
    <div className={styles.toolbar}>
      <h2 className={styles.count} aria-live="polite">
        {loading ? 'Đang tải sách…' : `${total.toLocaleString('vi-VN')} kết quả`}
      </h2>
      <div className={styles.controls}>
        <button type="button" className={styles.filterButton} onClick={onOpenFilters}>
          <FilterIcon size={16} />
          Bộ lọc{activeFilterCount > 0 && <span className={styles.filterCount}>{activeFilterCount}</span>}
        </button>
        <div className={styles.sortField}>
          <label htmlFor="catalog-sort" className={styles.sortLabel}>Sắp xếp:</label>
          <select
            id="catalog-sort"
            className={styles.sortSelect}
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <ChevronDownIcon size={14} className={styles.sortChevron} />
        </div>
        <div className={styles.views} role="group" aria-label="Kiểu hiển thị">
          <button
            type="button"
            className={view === 'grid' ? `${styles.view} ${styles.viewOn}` : styles.view}
            aria-pressed={view === 'grid'}
            onClick={() => onViewChange('grid')}
          >
            <GridIcon size={16} />
            <span>Lưới</span>
          </button>
          <button
            type="button"
            className={view === 'list' ? `${styles.view} ${styles.viewOn}` : styles.view}
            aria-pressed={view === 'list'}
            onClick={() => onViewChange('list')}
          >
            <ListIcon size={16} />
            <span>Danh sách</span>
          </button>
        </div>
      </div>
    </div>
  );
}
