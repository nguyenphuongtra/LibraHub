import { normalizeText } from './text';

const STATUS_MAP = {
  available: { label: 'Có sẵn', tone: 'ok' },
  borrowed: { label: 'Đang mượn', tone: 'info' },
  reserved: { label: 'Đã đặt trước', tone: 'warn' },
  lost: { label: 'Đã mất', tone: 'danger' },
  damaged: { label: 'Hư hỏng', tone: 'orange' },
  maintenance: { label: 'Bảo trì', tone: 'muted' },
};

const CONDITION_MAP = {
  new: 'Mới',
  good: 'Tốt',
  fair: 'Khá',
  old: 'Cũ',
  worn: 'Cũ',
  damaged: 'Hư hỏng',
};

export function effectiveCopyStatus(copy) {
  const status = normalizeText(copy.status);
  if (status === 'available' && normalizeText(copy.condition) === 'damaged') return 'damaged';
  return status;
}

export function copyStatusBadge(copy) {
  const key = effectiveCopyStatus(copy);
  return STATUS_MAP[key] ?? { label: copy.status || 'Không rõ', tone: 'muted' };
}

export function copyConditionLabel(copy) {
  const key = normalizeText(copy.condition);
  return CONDITION_MAP[key] ?? (copy.condition || '—');
}

export function summarizeCopies(copies) {
  const available = copies.filter((copy) => effectiveCopyStatus(copy) === 'available');
  return { total: copies.length, available: available.length, availableCopies: available };
}

export function ratingStats(reviews) {
  const count = reviews.length;
  const buckets = [5, 4, 3, 2, 1].map((stars) => {
    const matching = reviews.filter((review) => Number(review.rating) === stars).length;
    return { stars, count: matching, percent: count ? Math.round((matching / count) * 100) : 0 };
  });
  const average = count ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / count : 0;
  return { count, average, buckets };
}

export function formatAverage(value) {
  return value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatReviewDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function initialsOf(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const REVIEW_SORTS = [
  { value: 'newest', label: 'Mới nhất trước' },
  { value: 'oldest', label: 'Cũ nhất trước' },
  { value: 'high', label: 'Điểm cao nhất' },
  { value: 'low', label: 'Điểm thấp nhất' },
];

export function sortReviews(reviews, sort) {
  const list = [...reviews];
  const time = (review) => new Date(review.reviewDate ?? review.createdAt).getTime();
  switch (sort) {
    case 'oldest':
      return list.sort((a, b) => time(a) - time(b));
    case 'high':
      return list.sort((a, b) => b.rating - a.rating || time(b) - time(a));
    case 'low':
      return list.sort((a, b) => a.rating - b.rating || time(b) - time(a));
    default:
      return list.sort((a, b) => time(b) - time(a));
  }
}
