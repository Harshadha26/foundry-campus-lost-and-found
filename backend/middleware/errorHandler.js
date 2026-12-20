const multer = require('multer');
const { ZodError } = require('zod');
const { config } = require('../config/env');

function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    message: 'The requested API endpoint does not exist.',
  });
}

function errorHandler(err, _req, res, _next) {
  // Zod validation errors
  if (err instanceof ZodError) {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return res.status(400).json({
      success: false,
      message: err.issues[0]?.message || 'Please check the form fields and try again.',
      errors: fieldErrors,
    });
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `Image file is too large. Maximum allowed size is ${config.maxImageSizeMb} MB.`,
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Image upload failed. Please upload a single valid image file.',
    });
  }

  // PostgreSQL unique constraint violations
  if (err.code === '23505') {
    const detail = (err.detail || err.message || '').toLowerCase();
    if (detail.includes('email')) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
        errors: { email: 'Email address is already registered.' },
      });
    }
    if (detail.includes('student_id')) {
      return res.status(409).json({
        success: false,
        message: 'An account with this Student ID already exists.',
        errors: { studentId: 'Student ID is already registered.' },
      });
    }
    return res.status(409).json({
      success: false,
      message: 'A record with these unique details already exists.',
    });
  }

  // PostgreSQL invalid UUID / input syntax
  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  // Operational AppError
  if (err.isOperational) {
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }

  // Unexpected errors (do not leak stack traces or SQL details to clients)
  console.error('[Error]', err);
  return res.status(500).json({
    success: false,
    message: config.isProduction
      ? 'Something went wrong on the server. Please try again later.'
      : err.message || 'Internal server error.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
