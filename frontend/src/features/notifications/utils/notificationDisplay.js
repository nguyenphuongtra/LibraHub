export const NOTIFICATION_TYPES = [
  {
    value: 'ReservationReady',
    label: 'Sách đặt trước sẵn sàng',
    tone: 'success',
    actionTo: '/reservations',
    actionLabel: 'Xem đặt trước',
  },
  {
    value: 'RenewalReviewed',
    label: 'Kết quả gia hạn',
    tone: 'info',
    actionTo: '/borrowings',
    actionLabel: 'Xem sách đang mượn',
  },
  {
    value: 'DueSoon',
    label: 'Sắp đến hạn trả',
    tone: 'warning',
    actionTo: '/borrowings',
    actionLabel: 'Xem sách đang mượn',
  },
  {
    value: 'Overdue',
    label: 'Quá hạn trả sách',
    tone: 'danger',
    actionTo: '/fines',
    actionLabel: 'Xem tiền phạt',
  },
  {
    value: 'Fine',
    label: 'Thông báo tiền phạt',
    tone: 'danger',
    actionTo: '/fines',
    actionLabel: 'Xem tiền phạt',
  },
  {
    value: 'System',
    label: 'Hệ thống',
    tone: 'neutral',
    actionTo: null,
    actionLabel: null,
  },
];

const TYPE_MAP = new Map(NOTIFICATION_TYPES.map((item) => [item.value.toLowerCase(), item]));

export function getNotificationTypeMeta(type) {
  const raw = String(type ?? '').trim();
  const normalized = raw.toLowerCase();
  if (TYPE_MAP.has(normalized)) {
    return TYPE_MAP.get(normalized);
  }
  if (normalized.includes('reserv')) {
    return {
      value: raw || 'Reservation',
      label: raw || 'Đặt trước',
      tone: 'success',
      actionTo: '/reservations',
      actionLabel: 'Xem đặt trước',
    };
  }
  if (normalized.includes('renew') || normalized.includes('borrow')) {
    return {
      value: raw || 'Borrowing',
      label: raw || 'Mượn / Gia hạn',
      tone: 'info',
      actionTo: '/borrowings',
      actionLabel: 'Xem sách đang mượn',
    };
  }
  if (normalized.includes('overdue') || normalized.includes('fine') || normalized.includes('pay')) {
    return {
      value: raw || 'Fine',
      label: raw || 'Tiền phạt',
      tone: 'danger',
      actionTo: '/fines',
      actionLabel: 'Xem tiền phạt',
    };
  }
  return {
    value: raw || 'System',
    label: raw || 'Thông báo',
    tone: 'neutral',
    actionTo: null,
    actionLabel: null,
  };
}

function parseUtcDate(value) {
  if (!value) return null;
  const text = String(value);
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(text);
  const parsed = new Date(hasZone ? text : `${text}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatNotificationDate(value) {
  const date = parseUtcDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(value) {
  const date = parseUtcDate(value);
  if (!date) return '';
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });

  if (absSeconds < 60) return 'Vừa xong';
  if (absSeconds < 3600) return rtf.format(Math.round(diffSeconds / 60), 'minute');
  if (absSeconds < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  if (absSeconds < 86400 * 7) return rtf.format(Math.round(diffSeconds / 86400), 'day');
  return formatNotificationDate(value);
}
