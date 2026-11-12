import styles from './BookDetailTabs.module.css';

export default function DescriptionTab({ description }) {
  const paragraphs = String(description ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <div className={styles.description}>
      <h2 className={styles.title}>Về cuốn sách</h2>
      {paragraphs.length === 0 ? (
        <p className={styles.muted}>Chưa có mô tả cho cuốn sách này.</p>
      ) : (
        paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
      )}
    </div>
  );
}
