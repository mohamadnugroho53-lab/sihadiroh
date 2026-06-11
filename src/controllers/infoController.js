const { query } = require('../../db/connection');

/**
 * Get all published school announcements
 */
async function getAnnouncements(req, res) {
  try {
    const list = await query.all(
      'SELECT id, judul, isi, tanggal FROM pengumuman ORDER BY tanggal DESC, id DESC'
    );

    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat berita pengumuman sekolah.',
      error: err.message
    });
  }
}

/**
 * Publish a new announcement (Admin Only)
 */
async function publishAnnouncement(req, res) {
  const { judul, isi, tanggal } = req.body;

  if (!judul || !isi) {
    return res.status(400).json({
      success: false,
      message: 'Input tidak lengkap. Judul dan Isi pengumuman wajib dimasukkan.'
    });
  }

  const publishDate = tanggal || new Date().toISOString().split('T')[0];

  try {
    await query.run(
      'INSERT INTO pengumuman (judul, isi, tanggal) VALUES (?, ?, ?)',
      [judul, isi, publishDate]
    );

    return res.status(201).json({
      success: true,
      message: 'Pengumuman sekolah berhasil dipublikasikan!'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mempublikasikan pengumuman.',
      error: err.message
    });
  }
}

/**
 * Delete an announcement from board (Admin Only)
 */
async function deleteAnnouncement(req, res) {
  const { id } = req.params;

  try {
    const result = await query.run('DELETE FROM pengumuman WHERE id = ?', [id]);
    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengumuman tidak ditemukan.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Pengumuman berhasil diarsipkan / dihapus.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus pengumuman.',
      error: err.message
    });
  }
}

module.exports = {
  getAnnouncements,
  publishAnnouncement,
  deleteAnnouncement
};
