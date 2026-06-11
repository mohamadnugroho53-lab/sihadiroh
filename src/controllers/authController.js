const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../../db/connection');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'superkeysihadirohschoolattendance2026!';

/**
 * Handle Login Controller
 */
async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Username dan Password wajib diisi.'
    });
  }

  try {
    // Fetch user by username
    const user = await query.get(
      'SELECT * FROM users WHERE username = ? COLLATE NOCASE',
      [username]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda dinonaktifkan oleh administrator.'
      });
    }

    // Compare Password
    const isMatched = await bcrypt.compare(password, user.password_hash);
    if (!isMatched) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }

    // Build sub profile query based on role
    let profile = null;
    if (user.role === 'SISWA') {
      profile = await query.get('SELECT * FROM siswa WHERE user_id = ?', [user.id]);
    } else if (user.role === 'GURU') {
      profile = await query.get('SELECT * FROM guru WHERE user_id = ?', [user.id]);
    } else if (user.role === 'STAFF') {
      profile = await query.get('SELECT * FROM staff WHERE user_id = ?', [user.id]);
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' } // Secure session
    );

    return res.status(200).json({
      success: true,
      message: 'Login berhasil!',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          status: user.status,
          created_at: user.created_at,
          profile: profile
        }
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan sistem saat melakukan login.',
      error: err.message
    });
  }
}

/**
 * Get Profile Detail Controller
 */
async function getProfile(req, res) {
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let profile = null;
    let queryStr = '';

    if (role === 'SISWA') {
      profile = await query.get('SELECT * FROM siswa WHERE user_id = ?', [userId]);
    } else if (role === 'GURU') {
      profile = await query.get('SELECT * FROM guru WHERE user_id = ?', [userId]);
    } else if (role === 'STAFF') {
      profile = await query.get('SELECT * FROM staff WHERE user_id = ?', [userId]);
    }

    return res.status(200).json({
      success: true,
      data: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,
        profile: profile
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat profil pengguna.',
      error: err.message
    });
  }
}

/**
 * Update Profile Details Controller
 */
async function updateProfile(req, res) {
  const userId = req.user.id;
  const role = req.user.role;
  const { email, nama, alamat, foto } = req.body;

  try {
    // 1. Update Core User parameters if email provided
    if (email) {
      await query.run('UPDATE users SET email = ? WHERE id = ?', [email, userId]);
    }

    // 2. Update Role-specific profile table
    if (role === 'SISWA') {
      await query.run(
        'UPDATE siswa SET nama = COALESCE(?, nama), alamat = COALESCE(?, alamat), foto = COALESCE(?, foto) WHERE user_id = ?',
        [nama, alamat, foto, userId]
      );
    } else if (role === 'GURU') {
      await query.run(
        'UPDATE guru SET nama = COALESCE(?, nama), alamat = COALESCE(?, alamat), foto = COALESCE(?, foto) WHERE user_id = ?',
        [nama, alamat, foto, userId]
      );
    } else if (role === 'STAFF') {
      await query.run(
        'UPDATE staff SET nama = COALESCE(?, nama), alamat = COALESCE(?, alamat), foto = COALESCE(?, foto) WHERE user_id = ?',
        [nama, alamat, foto, userId]
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui!'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui profil.',
      error: err.message
    });
  }
}

module.exports = {
  login,
  getProfile,
  updateProfile
};
