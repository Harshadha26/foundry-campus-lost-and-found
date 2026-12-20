const userModel = require('../models/userModel');
const itemModel = require('../models/itemModel');
const { AppError } = require('../utils/constants');
const { updateProfileSchema } = require('../utils/validators');
const { toSafeUser } = require('./authController');

async function getMe(req, res, next) {
  try {
    const stats = await itemModel.getStatsForUser(req.user.id);
    return res.status(200).json({
      success: true,
      user: toSafeUser(req.user),
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const parsed = updateProfileSchema.parse(req.body || {});

    if (parsed.email && parsed.email.toLowerCase() !== req.user.email.toLowerCase()) {
      const existing = await userModel.findByEmail(parsed.email);
      if (existing && existing.id !== req.user.id) {
        return next(
          new AppError('Another account is already using this email address.', 409, {
            email: 'Email address is already in use.',
          })
        );
      }
    }

    const updated = await userModel.updateProfile(req.user.id, parsed);
    const stats = await itemModel.getStatsForUser(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: toSafeUser(updated),
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  updateMe,
};
