const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middlewares/authMiddleware');

// User Management (Admin Only)
router.get('/users', authenticateToken, requireAdmin, adminController.getAllUsers);
router.post('/users', authenticateToken, requireAdmin, adminController.createUser);
router.put('/users/:id/status', authenticateToken, requireAdmin, adminController.toggleUserStatus);

// QR Code Management (Admin Only)
router.get('/qrcodes', authenticateToken, requireAdmin, adminController.getQRCodes);
router.post('/qrcodes', authenticateToken, requireAdmin, adminController.createQRCode);
router.delete('/qrcodes/:id', authenticateToken, requireAdmin, adminController.deleteQRCode);

// Permissions Resolution (Admin Only)
router.get('/permits', authenticateToken, requireAdmin, adminController.getAllPermitRequests);
router.put('/permits/:id/resolve', authenticateToken, requireAdmin, adminController.resolvePermitRequest);

module.exports = router;
