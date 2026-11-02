import { useState } from 'react';
import styles from './BookFilter.module.css';

const percent = (value, min, max) => (max === min ? 0 : ((value - min) / (max - min)) * 100);

/**
 * Thanh chọn khoảng năm xuất bản bằng hai <input type="range"> chồng nhau
 * (bàn phím và trình đọc màn hình dùng được). Kéo thì chỉ đổi giá trị nháp,
 * thả chuột / nhả phím / rời ô mới ghi vào bộ lọc.
 */
export default function YearRangeSlider({ min, max, from, to, onCommit }) {
  const [draft, setDraft] = useState(null);
  const low = draft?.from ?? from ?? min;
  const high = draft?.to ?? to ?? max;

  function change(side, raw) {
    const value = Number(raw);
    setDraft(side === 'from' ? { from: Math.min(value, high), to: high } : { from: low, to: Math.max(value, low) });
  }
  function commit() {
    if (!draft) return;
    onCommit(draft.from <= min ? null : draft.from, draft.to >= max ? null : draft.to);
    setDraft(null);
  }
  const handlers = { onPointerUp: commit, onKeyUp: commit, onBlur: commit };

  return (
    <div className={styles.yearRange}>
      <div className={styles.yearValues}>
        <span>{low}</span>
        <span aria-hidden="true">—</span>
        <span>{high}</span>
      </div>
      <div
        className={styles.slider}
        style={{ '--from': `${percent(low, min, max)}%`, '--to': `${percent(high, min, max)}%` }}
      >
        <div className={styles.track} />
        <div className={styles.trackFill} />
        <input
          className={styles.thumb}
          style={{ zIndex: low > min + (max - min) / 2 ? 3 : 2 }}
          type="range"
          min={min}
          max={max}
          step={1}
          value={low}
          aria-label="Từ năm xuất bản"
          onChange={(event) => change('from', event.target.value)}
          {...handlers}
        />
        <input
          className={styles.thumb}
          style={{ zIndex: 2 }}
          type="range"
          min={min}
          max={max}
          step={1}
          value={high}
          aria-label="Đến năm xuất bản"
          onChange={(event) => change('to', event.target.value)}
          {...handlers}
        />
      </div>
    </div>
  );
}
