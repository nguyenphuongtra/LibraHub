import { useState } from 'react';
import { StarIcon } from './icons';
import a11y from './a11y.module.css';
import styles from './StarRating.module.css';

export default function StarRating({ value, size = 16, label }) {
  const percent = Math.max(0, Math.min(5, value)) * 20;
  return (
    <span className={styles.stars} role="img" aria-label={label ?? `${value} trên 5 sao`}>
      <span className={styles.row}>
        {[1, 2, 3, 4, 5].map((star) => <StarIcon key={star} size={size} />)}
      </span>
      <span className={`${styles.row} ${styles.fill}`} style={{ width: `${percent}%` }}>
        {[1, 2, 3, 4, 5].map((star) => <StarIcon key={star} size={size} />)}
      </span>
    </span>
  );
}

export function StarInput({ value, onChange, disabled, name = 'rating', size = 24 }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className={styles.input} role="radiogroup" aria-label="Điểm đánh giá" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <label
          key={star}
          className={star <= shown ? `${styles.choice} ${styles.chosen}` : styles.choice}
          onMouseEnter={() => !disabled && setHover(star)}
        >
          <input
            className={a11y.srOnly}
            type="radio"
            name={name}
            value={star}
            checked={value === star}
            disabled={disabled}
            onChange={() => onChange(star)}
          />
          <StarIcon size={size} />
          <span className={a11y.srOnly}>{star} sao</span>
        </label>
      ))}
    </div>
  );
}
