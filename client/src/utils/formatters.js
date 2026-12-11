// Change these defaults to switch currency formatting across the app.
export const CURRENCY_CONFIG = {
  currency: 'USD',
  locale: 'en-US',
};

export const EXPENSE_TYPES = ['expense', 'income'];

export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'rent',
  'utilities',
  'shopping',
  'health',
  'entertainment',
  'salary',
  'other',
];

const currencyFormatter = new Intl.NumberFormat(CURRENCY_CONFIG.locale, {
  style: 'currency',
  currency: CURRENCY_CONFIG.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatCurrency = (amount) => currencyFormatter.format(Number(amount) || 0);

export const formatDate = (value) => {
  if (!value) return '';
  return new Intl.DateTimeFormat(CURRENCY_CONFIG.locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
};

export const formatDateForInput = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString().slice(0, 10) : parsed.toISOString().slice(0, 10);
};

export const formatMonth = (monthKey) => {
  if (!monthKey) return '';
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return monthKey;
  return new Intl.DateTimeFormat(CURRENCY_CONFIG.locale, {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)));
};

export const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
