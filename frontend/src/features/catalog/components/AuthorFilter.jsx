import { useState } from 'react';
import { PlusIcon } from '../../../components/ui/icons';
import a11y from '../../../components/ui/a11y.module.css';
import { normalizeText } from '../utils/text';
import FilterCheckbox from './FilterCheckbox';
import styles from './BookFilter.module.css';

const COLLAPSED_COUNT = 5;

export default function AuthorFilter({ authors, selected, onChange }) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const needle = normalizeText(query);
  const matches = needle ? authors.filter((author) => normalizeText(author.name).includes(needle)) : authors;
  // Tác giả đã chọn luôn nằm trên cùng để người dùng thấy và bỏ chọn được.
  const ordered = [
    ...matches.filter((author) => selected.includes(author.id)),
    ...matches.filter((author) => !selected.includes(author.id)),
  ];
  const showAll = expanded || Boolean(needle);
  const visible = showAll ? ordered : ordered.slice(0, COLLAPSED_COUNT);
  const hiddenCount = ordered.length - visible.length;

  function toggle(id, checked) {
    onChange(checked ? [...selected, id] : selected.filter((value) => value !== id));
  }

  return (
    <div className={styles.list}>
      <label className={styles.searchLabel}>
        <span className={a11y.srOnly}>Tìm tác giả</span>
        <input
          className={styles.search}
          type="search"
          value={query}
          placeholder="Tìm tác giả…"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {visible.map((author) => (
        <FilterCheckbox
          key={author.id}
          label={author.name}
          count={author.count}
          checked={selected.includes(author.id)}
          disabled={author.count === 0 && !selected.includes(author.id)}
          onChange={(checked) => toggle(author.id, checked)}
        />
      ))}
      {ordered.length === 0 && <p className={styles.hint}>Không có tác giả phù hợp.</p>}
      {!needle && ordered.length > COLLAPSED_COUNT && (
        <button type="button" className={styles.more} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Thu gọn' : `Xem thêm ${hiddenCount}`}
          {!expanded && <PlusIcon size={12} />}
        </button>
      )}
    </div>
  );
}
