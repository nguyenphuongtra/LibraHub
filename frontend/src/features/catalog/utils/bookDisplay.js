// Bìa chữ khi sách chưa có ảnh bìa: màu pastel ổn định theo id sách.
const COVER_TINTS = ['#fff4d6', '#feecee', '#eef0ff', '#e7f7f3', '#e6f3fb'];

export function coverTint(id) {
  const text = String(id ?? '');
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return COVER_TINTS[hash % COVER_TINTS.length];
}

export function authorLine(authors) {
  if (!authors?.length) return '';
  return authors.map((author) => author.name).join(', ');
}
