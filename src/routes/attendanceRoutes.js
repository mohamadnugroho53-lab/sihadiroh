const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { authenticateToken, requireEducatorOrAdmin } = require('../middlewares/authMiddleware');

// Get personal attendance logs
router.get('/my-attendance', authenticateToken, attendanceController.getUserAttendance);

// Get general daily statistics (Educator or Admin only)
router.get('/today', authenticateToken, requireEducatorOrAdmin, attendanceController.getSchoolAttendanceToday);

// Scan and log a new entry/exit code
router.post('/scan', authenticateToken, attendanceController.scanQRCodePresensi);

module.exports = router;
