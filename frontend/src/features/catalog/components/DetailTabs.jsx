import { useRef } from 'react';
import styles from './DetailTabs.module.css';

export default function DetailTabs({ tabs, active, onChange, idPrefix = 'detail' }) {
  const refs = useRef({});

  function handleKey(event, index) {
    const last = tabs.length - 1;
    let next = null;
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  }

  return (
    <div className={styles.list} role="tablist" aria-label="Thông tin chi tiết">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(node) => { refs.current[tab.id] = node; }}
          id={`${idPrefix}-tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          aria-controls={`${idPrefix}-panel-${tab.id}`}
          tabIndex={active === tab.id ? 0 : -1}
          className={active === tab.id ? `${styles.tab} ${styles.on}` : styles.tab}
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => handleKey(event, index)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
