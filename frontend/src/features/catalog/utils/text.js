// Chuẩn hóa chuỗi để so khớp không phân biệt hoa/thường và dấu tiếng Việt.
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const LANGUAGE_ALIASES = {
  vi: 'vi', vie: 'vi', vn: 'vi', vietnamese: 'vi', 'tieng viet': 'vi',
  en: 'en', eng: 'en', english: 'en', 'tieng anh': 'en',
};
const LANGUAGE_LABELS = { vi: 'Tiếng Việt', en: 'Tiếng Anh' };

// Gộp các cách ghi khác nhau của cùng một ngôn ngữ ("Vietnamese", "vi", "Tiếng Việt").
export function languageKey(language) {
  const normalized = normalizeText(language);
  if (!normalized) return '';
  return LANGUAGE_ALIASES[normalized] ?? normalized;
}

export function languageLabel(key, fallback) {
  return LANGUAGE_LABELS[key] ?? (fallback?.trim() || key);
}

export function formatRating(value) {
  return Number(value).toFixed(1);
}
