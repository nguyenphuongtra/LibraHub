export function buildCatalogUrl({
  keyword = '',
  categoryId = '',
} = {}) {
  const params = new URLSearchParams();

  if (keyword.trim()) {
    params.set('q', keyword.trim());
  }

  if (categoryId) {
    params.append('category', categoryId);
  }

  const query = params.toString();

  return query ? `/books?${query}` : '/books';
}
