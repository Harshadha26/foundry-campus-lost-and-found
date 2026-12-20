export const CATEGORIES = [
  'Electronics',
  'Books and Notes',
  'ID Cards',
  'Bags',
  'Water Bottles',
  'Accessories',
  'Clothing',
  'Keys',
  'Other',
];

export const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently Reported' },
  { value: 'date_lost', label: 'Most Recently Lost' },
  { value: 'reward_desc', label: 'Highest Reward' },
  { value: 'oldest', label: 'Oldest First' },
];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const CURRENCY_SYMBOL = import.meta.env.VITE_CURRENCY_SYMBOL || '₹';
