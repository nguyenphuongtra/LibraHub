import StarRating from '../../../components/ui/StarRating';
import { formatAverage } from '../utils/bookDetail';
import styles from './RatingSummary.module.css';

export default function RatingSummary({ stats }) {
  if (stats.count === 0) {
    return (
      <div className={styles.card}>
        <p className={styles.empty}>Chưa có đánh giá nào cho cuốn sách này.</p>
      </div>
    );
  }
  return (
    <div className={styles.card}>
      <div className={styles.score}>
        <p className={styles.average}>
          {formatAverage(stats.average)} <span>/ 5</span>
        </p>
        <StarRating value={stats.average} size={16} label={`${formatAverage(stats.average)} trên 5 sao`} />
        <p className={styles.count}>{stats.count} lượt đánh giá</p>
      </div>
      <ul className={styles.bars} aria-label="Phân bố điểm đánh giá">
        {stats.buckets.map((bucket) => (
          <li key={bucket.stars} className={styles.row}>
            <span className={styles.label}>{bucket.stars} ★</span>
            <span className={styles.track}>
              <span className={styles.value} style={{ width: `${bucket.percent}%` }} />
            </span>
            <span className={styles.percent}>{bucket.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
