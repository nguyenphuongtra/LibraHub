import styles from './BookCard.module.css';

export default function BookCardSkeleton({ view = 'grid' }) {
  return (
    <li className={view === 'list' ? `${styles.item} ${styles.list}` : styles.item} aria-hidden="true">
      <div className={`${styles.card} ${styles.skeleton}`}>
        <div className={`${styles.cover} ${styles.skeletonBlock}`} />
        <div className={styles.body}>
          <span className={`${styles.skeletonLine} ${styles.skeletonWide}`} />
          <span className={`${styles.skeletonLine} ${styles.skeletonNarrow}`} />
          <span className={`${styles.skeletonLine} ${styles.skeletonPill}`} />
        </div>
      </div>
    </li>
  );
}
