const express = require('express');
const router = express.Router();
const infoController = require('../controllers/infoController');
const { authenticateToken, requireAdmin } = require('../middlewares/authMiddleware');

// Get all announcements (Publicly readable)
router.get('/', infoController.getAnnouncements);

// Publish or delete announcements (Admin Only)
router.post('/', authenticateToken, requireAdmin, infoController.publishAnnouncement);
router.delete('/:id', authenticateToken, requireAdmin, infoController.deleteAnnouncement);

module.exports = router;
