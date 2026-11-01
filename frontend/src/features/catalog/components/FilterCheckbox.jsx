import styles from './BookFilter.module.css';

export default function FilterCheckbox({ label, count, checked, disabled, onChange }) {
  return (
    <label className={disabled ? `${styles.option} ${styles.optionDisabled}` : styles.option}>
      <input
        className={styles.checkbox}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={checked ? `${styles.optionText} ${styles.optionChecked}` : styles.optionText}>
        {label}
        {count !== undefined && <span className={styles.optionCount}> ({count})</span>}
      </span>
    </label>
  );
}
