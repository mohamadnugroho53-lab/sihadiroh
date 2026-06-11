const bcrypt = require('bcryptjs');
const { query } = require('../../db/connection');

/**
 * Get all users with their profile cards based on roles
 */
async function getAllUsers(req, res) {
  try {
    const users = await query.all(
      'SELECT id, username, email, role, status, created_at FROM users ORDER BY id DESC'
    );

    // Resolve detailed profiles for users
    const usersWithProfiles = await Promise.all(
      users.map(async (u) => {
        let profile = null;
        if (u.role === 'SISWA') {
          profile = await query.get('SELECT * FROM siswa WHERE user_id = ?', [u.id]);
        } else if (u.role === 'GURU') {
          profile = await query.get('SELECT * FROM guru WHERE user_id = ?', [u.id]);
        } else if (u.role === 'STAFF') {
          profile = await query.get('SELECT * FROM staff WHERE user_id = ?', [u.id]);
        }

        return {
          ...u,
          profile
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: usersWithProfiles
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat daftar pengguna.',
      error: err.message
    });
  }
}

/**
 * Create a new user with corresponding profile row
 */
async function createUser(req, res) {
  const { username, email, password, role, profileData } = req.body;

  if (!username || !email || !password || !role || !profileData) {
    return res.status(400).json({
      success: false,
      message: 'Input tidak lengkap. Pastikan username, email, password, role, dan data profil terisi.'
    });
  }

  try {
    // Check duplication
    const duplicate = await query.get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: 'Username atau Email sudah terdaftar di sistem.'
      });
    }

    // Hash Password
    const passwordHash = await bcrypt.hash(password, 10);

    // Start inserting user
    const newUser = await query.run(
      'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      [username, email, passwordHash, role, 'ACTIVE']
    );

    const userId = newUser.id;

    // Build specific sub-profiles based on selected school role
    if (role === 'SISWA') {
      const { nis, nama, tempatLahir, tanggalLahir, kelas, jurusan, alamat } = profileData;
      await query.run(
        `INSERT INTO siswa (user_id, nis, nama, tempat_lahir, tanggal_lahir, kelas, jurusan, alamat) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, nis, nama, tempatLahir, tanggalLahir, kelas, jurusan, alamat]
      );
    } else if (role === 'GURU') {
      const { nip, nama, tempatLahir, tanggalLahir, jabatan, alamat } = profileData;
      await query.run(
        `INSERT INTO guru (user_id, nip, nama, tempat_lahir, tanggal_lahir, jabatan, alamat) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, nip, nama, tempatLahir, tanggalLahir, jabatan, alamat]
      );
    } else if (role === 'STAFF') {
      const { nik, nama, tempatLahir, tanggalLahir, jabatan, alamat } = profileData;
      await query.run(
        `INSERT INTO staff (user_id, nik, nama, tempat_lahir, tanggal_lahir, jabatan, alamat) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, nik, nama, tempatLahir, tanggalLahir, jabatan, alamat]
      );
    }

    return res.status(201).json({
      success: true,
      message: `Pengguna baru dengan peran ${role} berhasil dibuat!`,
      data: { userId }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat pengguna baru.',
      error: err.message
    });
  }
}

/**
 * Toggle active status of user credentials
 */
async function toggleUserStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (status !== 'ACTIVE' && status !== 'INACTIVE') {
    return res.status(400).json({
      success: false,
      message: 'Status tidak valid. Harus ACTIVE atau INACTIVE.'
    });
  }

  try {
    const user = await query.get('SELECT id FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan.'
      });
    }

    await query.run('UPDATE users SET status = ? WHERE id = ?', [status, id]);

    return res.status(200).json({
      success: true,
      message: `Status pengguna berhasil diperbarui menjadi ${status}.`
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui status pengguna.',
      error: err.message
    });
  }
}

/**
 * Manage QR Codes: Get list
 */
async function getQRCodes(req, res) {
  try {
    const codes = await query.all('SELECT * FROM qrcode ORDER BY id ASC');
    return res.status(200).json({
      success: true,
      data: codes
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat kode QR.',
      error: err.message
    });
  }
}

/**
 * Manage QR Codes: Create
 */
async function createQRCode(req, res) {
  const { jenis, kode } = req.body;

  if (!jenis || !kode) {
    return res.status(400).json({
      success: false,
      message: 'Wajib mengisi parameter jenis (MASUK/PULANG) dan kode.'
    });
  }

  try {
    const exist = await query.get('SELECT id FROM qrcode WHERE kode = ?', [kode]);
    if (exist) {
      return res.status(400).json({
        success: false,
        message: 'Kode QR ini sudah terdaftar sebelumnya.'
      });
    }

    await query.run(
      'INSERT INTO qrcode (jenis, kode, status) VALUES (?, ?, ?)',
      [jenis, kode, 'ACTIVE']
    );

    return res.status(201).json({
      success: true,
      message: 'Kode QR absensi baru berhasil didaftarkan.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat kode QR baru.',
      error: err.message
    });
  }
}

/**
 * Manage QR Codes: Delete
 */
async function deleteQRCode(req, res) {
  const { id } = req.params;

  try {
    const result = await query.run('DELETE FROM qrcode WHERE id = ?', [id]);
    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kode QR tidak ditemukan.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Kode QR berhasil dihapus dari sistem.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus kode QR.',
      error: err.message
    });
  }
}

/**
 * Review leave requests
 */
async function getAllPermitRequests(req, res) {
  try {
    const permits = await query.all(
      `SELECT i.*, u.username, u.email,
              COALESCE(s.nama, g.nama, st.nama) as nama_pengaju,
              COALESCE(s.kelas, 'Staff/Guru') as detail_pengaju,
              u.role
       FROM izin i
       JOIN users u ON i.user_id = u.id
       LEFT JOIN siswa s ON u.id = s.user_id
       LEFT JOIN guru g ON u.id = g.user_id
       LEFT JOIN staff st ON u.id = st.user_id
       ORDER BY i.id DESC`
    );

    return res.status(200).json({
      success: true,
      data: permits
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat berkas pengajuan izin.',
      error: err.message
    });
  }
}

/**
 * Resolve Permit/Leave sickness excuses: APPROVED or REJECTED.
 * If approved, automatically insert/upsert the "absensi" row as Sakit/Izin!
 */
async function resolvePermitRequest(req, res) {
  const { id } = req.params;
  const { status, catatanAdmin } = req.body; // status: "Disetujui" or "Ditolak"

  if (status !== 'Disetujui' && status !== 'Ditolak') {
    return res.status(400).json({
      success: false,
      message: 'Status pemrosesan harus Disetujui atau Ditolak.'
    });
  }

  try {
    const permit = await query.get('SELECT * FROM izin WHERE id = ?', [id]);
    if (!permit) {
      return res.status(404).json({
        success: false,
        message: 'Berkas pengajuan izin tidak ditemukan.'
      });
    }

    // Update the leave request row
    await query.run(
      'UPDATE izin SET status = ?, catatan_admin = ? WHERE id = ?',
      [status, catatanAdmin, id]
    );

    // If APPROVED: Sync state into daily "absensi" table!
    if (status === 'Disetujui') {
      const presenceStatus = permit.jenis_izin; // "Sakit" or "Izin" or "Dinas"
      
      // Check if attendance already logged for that user and date
      const attendance = await query.get(
        'SELECT id FROM absensi WHERE user_id = ? AND tanggal = ?',
        [permit.user_id, permit.tanggal]
      );

      if (attendance) {
        // Upsert state
        await query.run(
          'UPDATE absensi SET status = ?, jam_masuk = NULL, jam_pulang = NULL WHERE id = ?',
          [presenceStatus, attendance.id]
        );
      } else {
        // Create new daily row
        await query.run(
          'INSERT INTO absensi (user_id, tanggal, jam_masuk, jam_pulang, status) VALUES (?, ?, ?, ?, ?)',
          [permit.user_id, permit.tanggal, null, null, presenceStatus]
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: `Pengajuan izin berhasil diproses dengan keputusan: ${status}.`
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses pengajuan izin.',
      error: err.message
    });
  }
}

module.exports = {
  getAllUsers,
  createUser,
  toggleUserStatus,
  getQRCodes,
  createQRCode,
  deleteQRCode,
  getAllPermitRequests,
  resolvePermitRequest
};
