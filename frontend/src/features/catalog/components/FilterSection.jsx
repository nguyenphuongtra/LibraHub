import { ChevronDownIcon, ChevronUpIcon } from '../../../components/ui/icons';
import styles from './BookFilter.module.css';

export default function FilterSection({ id, title, open, onToggle, children }) {
  const bodyId = `catalog-filter-${id}`;
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => onToggle(id)}
        >
          <span>{title}</span>
          {open ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />}
        </button>
      </h3>
      <div id={bodyId} className={styles.sectionBody} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
