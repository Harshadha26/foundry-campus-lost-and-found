const multer = require('multer');
const { config } = require('../config/env');
const { ALLOWED_IMAGE_MIME_TYPES, AppError } = require('../utils/constants');

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: config.maxImageSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const mimetype = (file.mimetype || '').toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_IMAGE_MIME_TYPES, mimetype)) {
      return cb(
        new AppError(
          'Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP image.',
          400
        )
      );
    }
    return cb(null, true);
  },
});

const uploadSingleImage = upload.single('image');

/**
 * Allows endpoints (like PUT /api/items/:id) to accept either JSON or multipart/form-data.
 */
function optionalSingleImage(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return uploadSingleImage(req, res, next);
  }
  return next();
}

module.exports = {
  uploadSingleImage,
  optionalSingleImage,
};
