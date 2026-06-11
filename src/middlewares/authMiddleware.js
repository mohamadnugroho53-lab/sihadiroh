const jwt = require('jsonwebtoken');
const { query } = require('../../db/connection');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'superkeysihadirohschoolattendance2026!';

/**
 * Common Authenticate Middleware.
 * Decrypts JWT and loads standard user parameters.
 */
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Expecting "Bearer <Token>"

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Token otentikasi tidak ditemukan. Silakan login terlebih dahulu.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Validate if user exists in db
    const user = await query.get(
      'SELECT id, username, email, role, status FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Pengguna dengan token ini tidak lagi terdaftar.'
      });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda sedang dinonaktifkan oleh administrator.'
      });
    }

    // Attach user payload to request
    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Token otentikasi tidak valid atau telah kedaluwarsa.',
      error: err.message
    });
  }
}

/**
 * Access Control: Requires Super Admin Role.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Fitur ini hanya dapat diakses oleh Administrator.'
    });
  }
  next();
}

/**
 * Access Control: Requires Guru (Teacher) or Super Admin Role.
 */
function requireEducatorOrAdmin(req, res, next) {
  if (!req.user || (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'GURU')) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Anda tidak memiliki wewenang untuk melihat data ini.'
    });
  }
  next();
}

module.exports = {
  authenticateToken,
  requireAdmin,
  requireEducatorOrAdmin
};
