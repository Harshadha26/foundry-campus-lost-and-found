const itemModel = require('../models/itemModel');
const { AppError, CATEGORIES } = require('../utils/constants');
const {
  createItemSchema,
  updateItemSchema,
  statusSchema,
  isValidUuid,
  normalizeItemInput,
} = require('../utils/validators');
const { uploadItemImage, deleteItemImage } = require('../utils/storage');

async function listItems(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      location = '',
      sort = 'recent',
      status = 'Active',
      limit = 100,
    } = req.query;

    const items = await itemModel.listPublicItems({
      search: String(search),
      category: String(category),
      location: String(location),
      sort: String(sort),
      status: String(status),
      limit: Number(limit) || 100,
      viewerUserId: req.user ? req.user.id : null,
    });

    const stats = await itemModel.getPlatformStats();

    return res.status(200).json({
      success: true,
      items,
      total: items.length,
      stats,
      categories: CATEGORIES,
    });
  } catch (err) {
    return next(err);
  }
}

async function listLocations(_req, res, next) {
  try {
    const locations = await itemModel.listLocations();
    return res.status(200).json({
      success: true,
      locations,
    });
  } catch (err) {
    return next(err);
  }
}

async function listMyItems(req, res, next) {
  try {
    const items = await itemModel.listByUser(req.user.id);
    const stats = await itemModel.getStatsForUser(req.user.id);
    return res.status(200).json({
      success: true,
      items,
      stats,
    });
  } catch (err) {
    return next(err);
  }
}

async function getItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return next(new AppError('Invalid item identifier.', 400));
    }

    const item = await itemModel.getItemById(id, req.user ? req.user.id : null);
    if (!item) {
      return next(new AppError('Lost item report not found.', 404));
    }

    return res.status(200).json({
      success: true,
      item,
    });
  } catch (err) {
    return next(err);
  }
}

async function createItem(req, res, next) {
  let uploadedImageUrl = null;
  try {
    if (!req.file) {
      return next(
        new AppError('Please upload a photograph of the lost item (JPG, PNG, or WEBP).', 400, {
          image: 'Item photograph is required.',
        })
      );
    }

    const parsed = createItemSchema.parse(normalizeItemInput(req.body));
    uploadedImageUrl = await uploadItemImage(req.file);

    const item = await itemModel.createItem({
      userId: req.user.id,
      itemName: parsed.itemName,
      category: parsed.category,
      description: parsed.description,
      imageUrl: uploadedImageUrl,
      lostLocation: parsed.lostLocation,
      dateLost: parsed.dateLost,
      rewardAmount: parsed.rewardAmount ?? null,
    });

    return res.status(201).json({
      success: true,
      message: 'Lost item report published successfully.',
      item,
    });
  } catch (err) {
    if (uploadedImageUrl) {
      await deleteItemImage(uploadedImageUrl);
    }
    return next(err);
  }
}

async function updateItem(req, res, next) {
  let newImageUrl = null;
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return next(new AppError('Invalid item identifier.', 400));
    }

    const existing = await itemModel.getRawItemById(id);
    if (!existing) {
      return next(new AppError('Lost item report not found.', 404));
    }

    if (existing.user_id !== req.user.id) {
      return next(new AppError('You are only allowed to edit your own lost item reports.', 403));
    }

    const normalized = normalizeItemInput(req.body);
    const parsed = updateItemSchema.parse(normalized);

    const updates = { ...parsed };
    if (req.file) {
      newImageUrl = await uploadItemImage(req.file);
      updates.imageUrl = newImageUrl;
    }

    const updatedItem = await itemModel.updateItem(id, req.user.id, updates);

    if (newImageUrl && existing.image_url && existing.image_url !== newImageUrl) {
      await deleteItemImage(existing.image_url);
    }

    return res.status(200).json({
      success: true,
      message: 'Lost item report updated successfully.',
      item: updatedItem,
    });
  } catch (err) {
    if (newImageUrl) {
      await deleteItemImage(newImageUrl);
    }
    return next(err);
  }
}

async function updateItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return next(new AppError('Invalid item identifier.', 400));
    }

    const existing = await itemModel.getRawItemById(id);
    if (!existing) {
      return next(new AppError('Lost item report not found.', 404));
    }

    if (existing.user_id !== req.user.id) {
      return next(
        new AppError('You are only allowed to update the status of your own reports.', 403)
      );
    }

    const parsed = statusSchema.parse(req.body || {});
    const updatedItem = await itemModel.updateItemStatus(id, req.user.id, parsed.status);

    return res.status(200).json({
      success: true,
      message:
        parsed.status === 'Recovered'
          ? 'Item marked as Recovered! It has been removed from active lost-item listings.'
          : 'Item status changed back to Active.',
      item: updatedItem,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return next(new AppError('Invalid item identifier.', 400));
    }

    const existing = await itemModel.getRawItemById(id);
    if (!existing) {
      return next(new AppError('Lost item report not found.', 404));
    }

    if (existing.user_id !== req.user.id) {
      return next(new AppError('You are only allowed to delete your own lost item reports.', 403));
    }

    const deleted = await itemModel.deleteItem(id);
    if (deleted?.image_url) {
      await deleteItemImage(deleted.image_url);
    }

    return res.status(200).json({
      success: true,
      message: 'Lost item report deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listItems,
  listLocations,
  listMyItems,
  getItem,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
