export function buildCatalogUrl({ keyword = '', categoryId = '' } = {}) {
  const params = new URLSearchParams();
  if (keyword.trim()) params.set('keyword', keyword.trim());
  if (categoryId) params.set('categoryId', categoryId);
  const query = params.toString();
  return query ? `/books?${query}` : '/books';
}
