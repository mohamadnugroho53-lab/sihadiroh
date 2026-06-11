const { query } = require('../../db/connection');

/**
 * Get individual user's attendance history
 */
async function getUserAttendance(req, res) {
  const userId = req.user.id;

  try {
    const records = await query.all(
      'SELECT * FROM absensi WHERE user_id = ? ORDER BY tanggal DESC',
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: records
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat riwayat presensi.',
      error: err.message
    });
  }
}

/**
 * Get general today's attendance (Educators/Admins view)
 */
async function getSchoolAttendanceToday(req, res) {
  const today = new Date().toISOString().split('T')[0];

  try {
    const list = await query.all(
      `SELECT a.*, u.username, u.email, u.role,
              COALESCE(s.nama, g.nama, st.nama) as nama_lengkap,
              COALESCE(s.kelas, 'Staff/Guru') as instansi
       FROM absensi a
       JOIN users u ON a.user_id = u.id
       LEFT JOIN siswa s ON u.id = s.user_id
       LEFT JOIN guru g ON u.id = g.user_id
       LEFT JOIN staff st ON u.id = st.user_id
       WHERE a.tanggal = ?
       ORDER BY a.jam_masuk DESC`,
      [today]
    );

    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat rekap kehadiran hari ini.',
      error: err.message
    });
  }
}

/**
 * Scan QR Code to record entry/exit attendance
 */
async function scanQRCodePresensi(req, res) {
  const userId = req.user.id;
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      success: false,
      message: 'Kode QR tidak valid atau kosong.'
    });
  }

  try {
    // 1. Verify if Code exists and is active
    const qrEntity = await query.get(
      'SELECT * FROM qrcode WHERE kode = ? AND status = "ACTIVE"',
      [code]
    );

    if (!qrEntity) {
      return res.status(404).json({
        success: false,
        message: 'Kode QR tidak dikenali atau sedang tidak aktif.'
      });
    }

    const scanType = qrEntity.jenis; // "MASUK" or "PULANG"
    
    // Calculate current time parameters
    const now = new Date();
    // Format to local date (Asia/Jakarta or default system)
    // Offset correction for consistent simple date representation
    const offset = now.getTimezoneOffset();
    const localNow = new Date(now.getTime() - (offset*60*1000));
    const today = localNow.toISOString().split('T')[0]; // YYYY-MM-DD
    const currentTime = localNow.toISOString().split('T')[1].slice(0, 8); // HH:mm:ss

    // Check existing attendance row
    const existing = await query.get(
      'SELECT * FROM absensi WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );

    if (scanType === 'MASUK') {
      if (existing) {
        if (existing.jam_masuk) {
          return res.status(400).json({
            success: false,
            message: `Anda sudah melakukan absen MASUK hari ini pada pukul ${existing.jam_masuk}.`
          });
        } else {
          // Existed but maybe filled with "Izin/Sakit". Block check-in because they're excused!
          return res.status(400).json({
            success: false,
            message: `Tidak dapat melakukan absen. Status Anda hari ini terdaftar sebagai '${existing.status}'.`
          });
        }
      }

      // Record first entry
      await query.run(
        'INSERT INTO absensi (user_id, tanggal, jam_masuk, status) VALUES (?, ?, ?, ?)',
        [userId, today, currentTime, 'Hadir']
      );

      return res.status(200).json({
        success: true,
        message: 'Presensi MASUK berhasil dilakukan! Selamat belajar/bekerja.',
        data: {
          tanggal: today,
          jamMasuk: currentTime,
          status: 'Hadir'
        }
      });

    } else if (scanType === 'PULANG') {
      if (!existing || !existing.jam_masuk) {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat absen PULANG sebelum melakukan absen MASUK terlebih dahulu.'
        });
      }

      if (existing.jam_pulang) {
        return res.status(400).json({
          success: false,
          message: `Anda sudah melacak rute PULANG hari ini pada jam ${existing.jam_pulang}.`
        });
      }

      // Record exit
      await query.run(
        'UPDATE absensi SET jam_pulang = ? WHERE id = ?',
        [currentTime, existing.id]
      );

      return res.status(200).json({
        success: true,
        message: 'Presensi PULANG dikonfirmasi! Hati-hati di jalan.',
        data: {
          tanggal: today,
          jamMasuk: existing.jam_masuk,
          jamPulang: currentTime,
          status: 'Hadir'
        }
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Format jenis absensi tidak didukung.'
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan internal saat memproses presensi QR.',
      error: err.message
    });
  }
}

module.exports = {
  getUserAttendance,
  getSchoolAttendanceToday,
  scanQRCodePresensi
};
