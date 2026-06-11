const { query } = require('../../db/connection');

/**
 * Get dynamic leave requests for the logged in user
 */
async function getMyRequests(req, res) {
  const userId = req.user.id;

  try {
    const list = await query.all(
      'SELECT * FROM izin WHERE user_id = ? ORDER BY tanggal DESC',
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat berkas pengajuan izin Anda.',
      error: err.message
    });
  }
}

/**
 * Submit a new leave or sickness excuse request
 */
async function submitPermissionRequest(req, res) {
  const userId = req.user.id;
  const { jenisIzin, tanggal, keterangan, lampiran } = req.body;

  if (!jenisIzin || !tanggal || !keterangan) {
    return res.status(400).json({
      success: false,
      message: 'Kesalahan pengisian data. Parameter jenisIzin, tanggal, dan keterangan wajib dikirim.'
    });
  }

  const validTypes = ['Sakit', 'Izin', 'Dinas'];
  if (!validTypes.includes(jenisIzin)) {
    return res.status(400).json({
      success: false,
      message: 'Jenis pengajuan tidak dikenali. Harus salah satu dari: Sakit, Izin, Dinas.'
    });
  }

  try {
    // Save to DB
    await query.run(
      `INSERT INTO izin (user_id, jenis_izin, tanggal, keterangan, lampiran, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, jenisIzin, tanggal, keterangan, lampiran || null, 'Menunggu']
    );

    return res.status(201).json({
      success: true,
      message: 'Pengajuan izin berhasil diajukan! Harap tunggu konfirmasi pihak kurikulum / admin.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kegagalan saat menyimpan berkas pengajuan.',
      error: err.message
    });
  }
}

module.exports = {
  getMyRequests,
  submitPermissionRequest
};
