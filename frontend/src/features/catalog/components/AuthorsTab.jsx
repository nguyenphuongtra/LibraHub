import { Link } from 'react-router-dom';
import { initialsOf } from '../utils/bookDetail';
import styles from './BookDetailTabs.module.css';

export default function AuthorsTab({ authors }) {
  if (authors.length === 0) {
    return <p className={styles.muted}>Chưa có thông tin tác giả cho cuốn sách này.</p>;
  }
  return (
    <ul className={styles.authors}>
      {authors.map((author) => (
        <li key={author.id} className={styles.author}>
          <span className={styles.avatar} aria-hidden="true">{initialsOf(author.name)}</span>
          <div className={styles.authorBody}>
            <h3 className={styles.authorName}>{author.name}</h3>
            {author.nationality && <p className={styles.authorMeta}>Quốc tịch: {author.nationality}</p>}
            <p className={styles.authorBio}>{author.bio || 'Chưa có tiểu sử cho tác giả này.'}</p>
            <Link className={styles.authorLink} to={`/books?author=${encodeURIComponent(author.id)}`}>
              Xem các sách của tác giả
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
