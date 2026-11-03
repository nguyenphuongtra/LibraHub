import { useState } from 'react';
import { ChevronDownIcon, SearchIcon } from '../../../components/ui/icons';
import styles from './CatalogSearchBar.module.css';

const MULTIPLE = '__multiple';

export default function CatalogSearchBar({ keyword, categories, selectedCategories, onSearch, onCategoryChange }) {
  // Ô nhập giữ bản nháp riêng; khi từ khóa trên URL đổi từ bên ngoài (xóa chip) thì bản nháp bị bỏ.
  const [typed, setTyped] = useState({ base: keyword, value: keyword });
  const value = typed.base === keyword ? typed.value : keyword;

  const selectValue =
    selectedCategories.length === 0 ? '' : selectedCategories.length === 1 ? selectedCategories[0] : MULTIPLE;

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(value.trim());
  }
  function handleCategory(event) {
    const next = event.target.value;
    if (next === MULTIPLE) return;
    onCategoryChange(next ? [next] : []);
  }

  return (
    <form className={styles.form} role="search" onSubmit={handleSubmit}>
      <div className={styles.keyword}>
        <label className={styles.label} htmlFor="catalog-keyword">Tìm kiếm sách</label>
        <div className={styles.inputWrap}>
          <SearchIcon size={18} className={styles.searchIcon} />
          <input
            id="catalog-keyword"
            className={styles.input}
            type="search"
            value={value}
            placeholder="Tìm theo tên sách, tác giả, ISBN…"
            autoComplete="off"
            onChange={(event) => setTyped({ base: keyword, value: event.target.value })}
          />
        </div>
      </div>
      <div className={styles.category}>
        <label className={styles.label} htmlFor="catalog-category">Danh mục</label>
        <div className={styles.selectWrap}>
          <select id="catalog-category" className={styles.select} value={selectValue} onChange={handleCategory}>
            <option value="">Tất cả thể loại</option>
            {selectedCategories.length > 1 && (
              <option value={MULTIPLE}>{selectedCategories.length} thể loại đã chọn</option>
            )}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <ChevronDownIcon size={16} className={styles.chevron} />
        </div>
      </div>
      <button type="submit" className={styles.submit}>Tìm kiếm</button>
    </form>
  );
}
