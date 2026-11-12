import { useState } from 'react';
import { authorLine, coverTint } from '../utils/bookDisplay';
import styles from './DetailCover.module.css';

export default function DetailCover({ book, authors }) {
  const [failed, setFailed] = useState(false);
  const hasImage = book.coverImageUrl && !failed;
  const author = authorLine(authors.slice(0, 1));
  return (
    <figure className={styles.figure}>
      <div className={styles.cover} style={{ '--cover-tint': coverTint(book.id) }}>
        {hasImage ? (
          <img className={styles.image} src={book.coverImageUrl} alt={`Bìa sách ${book.title}`} onError={() => setFailed(true)} />
        ) : (
          <div className={styles.text} aria-hidden="true">
            <span className={styles.author}>{author}</span>
            <span className={styles.title}>{book.title}</span>
            {book.categoryName && <span className={styles.category}>{book.categoryName}</span>}
          </div>
        )}
      </div>
      {!hasImage && <figcaption className={styles.caption}>Ảnh bìa minh họa</figcaption>}
    </figure>
  );
}
