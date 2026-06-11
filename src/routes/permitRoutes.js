const express = require('express');
const router = express.Router();
const permitController = require('../controllers/permitController');
const { authenticateToken } = require('../middlewares/authMiddleware');

// Get personal leave submittal history (Sakit, Izin, Dinas)
router.get('/my-permits', authenticateToken, permitController.getMyRequests);

// Request a new classroom excuse / sick leave
router.post('/submit', authenticateToken, permitController.submitPermissionRequest);

module.exports = router;
