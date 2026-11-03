import { CloseIcon } from '../../../components/ui/icons';
import styles from './ActiveFilters.module.css';

export default function ActiveFilters({ chips, onRemove, onClearAll }) {
  if (chips.length === 0) return null;
  return (
    <ul className={styles.list} aria-label="Bộ lọc đang áp dụng">
      {chips.map((chip) => (
        <li key={chip.id} className={styles.item}>
          <span className={styles.chip}>
            <span className={styles.label}>{chip.label}</span>
            <button
              type="button"
              className={styles.remove}
              onClick={() => onRemove(chip)}
              aria-label={`Bỏ lọc ${chip.label}`}
            >
              <CloseIcon size={14} />
            </button>
          </span>
        </li>
      ))}
      <li className={styles.item}>
        <button type="button" className={styles.clear} onClick={onClearAll}>Xóa tất cả</button>
      </li>
    </ul>
  );
}
