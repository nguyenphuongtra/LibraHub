import { useState } from 'react';
import { authorLine, coverTint } from '../utils/bookDisplay';
import styles from './BookCard.module.css';

function titleSize(title) {
  if (title.length <= 18) return styles.titleL;
  if (title.length <= 36) return styles.titleM;
  return styles.titleS;
}

// Ảnh bìa nếu có; nếu không có hoặc tải lỗi thì dựng bìa chữ từ tên sách + tác giả.
export default function BookCover({ book }) {
  const [failed, setFailed] = useState(false);
  const tint = { '--cover-tint': coverTint(book.id) };
  if (book.coverImageUrl && !failed) {
    return (
      <div className={styles.cover} style={tint} aria-hidden="true">
        <img
          className={styles.coverImage}
          src={book.coverImageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  const author = authorLine(book.authors.slice(0, 1));
  return (
    <div className={`${styles.cover} ${styles.coverText}`} style={tint} aria-hidden="true">
      <span className={styles.coverAuthor}>{author}</span>
      <span className={`${styles.coverTitle} ${titleSize(book.title)}`}>{book.title}</span>
    </div>
  );
}
