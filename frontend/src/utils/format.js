import { CURRENCY_SYMBOL } from './constants';

export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number(amount) <= 0) {
    return null;
  }
  const num = Number(amount);
  const formatted = Number.isInteger(num)
    ? num.toLocaleString('en-IN')
    : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${CURRENCY_SYMBOL}${formatted}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Unknown date';
  const clean = String(dateStr).slice(0, 10);
  const date = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(date.getTime())) return clean;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoStr) {
  if (!isoStr) return '';
  const now = Date.now();
  const then = new Date(isoStr).getTime();
  if (Number.isNaN(then)) return '';
  const diffSec = Math.floor((now - then) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(isoStr);
}

export function buildMailtoLink(item) {
  const subject = encodeURIComponent(`[Foundry] Found your lost item: ${item.item_name}`);
  const body = encodeURIComponent(
    `Hi ${item.owner_name},\n\n` +
      `I saw your lost-item report on Foundry for "${item.item_name}" (lost near ${item.lost_location} on ${formatDate(item.date_lost)}).\n\n` +
      `I believe I may have found it or have information about it. Please let me know a convenient time and campus location to coordinate.\n\n` +
      `Best regards,`
  );
  return `mailto:${item.owner_email}?subject=${subject}&body=${body}`;
}

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export function getApiFieldErrors(err) {
  return err?.response?.data?.errors || {};
}

export function getTodayIsoDate() {
  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffset).toISOString().slice(0, 10);
}
