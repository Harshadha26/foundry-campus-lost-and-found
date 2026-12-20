const express = require('express');
const itemController = require('../controllers/itemController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { uploadSingleImage, optionalSingleImage } = require('../middleware/upload');

const router = express.Router();

// Static routes MUST come before /:id
router.get('/locations', itemController.listLocations);
router.get('/mine', requireAuth, itemController.listMyItems);

// Public lost item browsing (optionalAuth enriches `is_owner` safely when signed in)
router.get('/', optionalAuth, itemController.listItems);
router.get('/:id', optionalAuth, itemController.getItem);

// Protected mutations (requireAuth + ownership check in controller)
router.post('/', requireAuth, uploadSingleImage, itemController.createItem);
router.put('/:id', requireAuth, optionalSingleImage, itemController.updateItem);
router.patch('/:id/status', requireAuth, itemController.updateItemStatus);
router.delete('/:id', requireAuth, itemController.deleteItem);

module.exports = router;
