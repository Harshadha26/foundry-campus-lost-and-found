const CATEGORIES = [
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

const ITEM_STATUSES = ['Active', 'Recovered'];

const ALLOWED_IMAGE_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = {
  CATEGORIES,
  ITEM_STATUSES,
  ALLOWED_IMAGE_MIME_TYPES,
  UUID_REGEX,
  AppError,
};
