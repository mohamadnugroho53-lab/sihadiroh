const { query } = require('./connection');
const bcrypt = require('bcryptjs');

async function seed() {
  console.log('🌱 Starting database seeding operations...');

  try {
    // 1. Clean up existing records
    await query.run('DELETE FROM izin');
    await query.run('DELETE FROM absensi');
    await query.run('DELETE FROM qrcode');
    await query.run('DELETE FROM staff');
    await query.run('DELETE FROM guru');
    await query.run('DELETE FROM siswa');
    await query.run('DELETE FROM users');
    await query.run('DELETE FROM sqlite_sequence'); // Reset auto increments
    await query.run('DELETE FROM pengumuman');
    console.log('🧹 Cleaned pre-existing database rows.');

    // 2. Hash default passwords
    const adminHash = await bcrypt.hash('admin', 10);
    const siswaHash = await bcrypt.hash('siswa', 10);
    const guruHash = await bcrypt.hash('guru', 10);
    const staffHash = await bcrypt.hash('staff', 10);

    // 3. Create core user entries
    console.log('🔑 Registering users (admin, siswa, guru, staff)...');
    
    const adminUser = await query.run(
      'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      ['admin', 'admin@sihadiroh.sch.id', adminHash, 'SUPER_ADMIN', 'ACTIVE']
    );

    const siswaUser = await query.run(
      'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      ['siswa', 'fauzi@sihadiroh.sch.id', siswaHash, 'SISWA', 'ACTIVE']
    );

    const guruUser = await query.run(
      'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      ['guru', 'mulyono@sihadiroh.sch.id', guruHash, 'GURU', 'ACTIVE']
    );

    const staffUser = await query.run(
      'INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)',
      ['staff', 'hartono@sihadiroh.sch.id', staffHash, 'STAFF', 'ACTIVE']
    );

    // 4. Create Siswa, Guru, Staff profiles
    console.log('📋 Creating structural profiles linked to user IDs...');
    
    await query.run(
      `INSERT INTO siswa (user_id, nis, nama, tempat_lahir, tanggal_lahir, kelas, jurusan, alamat) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        siswaUser.id,
        '212211420',
        'Ahmad Fauzi',
        'Bandung',
        '2008-05-14',
        'XII RPL 1',
        'Rekayasa Perangkat Lunak',
        'Jl. Raya Sukamanah No. 42, Bandung'
      ]
    );

    await query.run(
      `INSERT INTO guru (user_id, nip, nama, tempat_lahir, tanggal_lahir, jabatan, alamat) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        guruUser.id,
        '198504122010121003',
        'Drs. Mulyono M.T.',
        'Sleman',
        '1985-04-12',
        'Guru Kejuruan RPL',
        'Jl. Merdeka Indah Blok B-21, Bandung'
      ]
    );

    await query.run(
      `INSERT INTO staff (user_id, nik, nama, tempat_lahir, tanggal_lahir, jabatan, alamat) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        staffUser.id,
        '3273102409840003',
        'Hartono Wibowo S.Pd.',
        'Magelang',
        '1984-09-24',
        'Kepala Tata Usaha',
        'Komp. Griya Makmur Regency No. 10, Bandung'
      ]
    );

    // 5. Seed QR Codes
    console.log('📸 Generating base QR Code scanners...');
    await query.run(
      'INSERT INTO qrcode (jenis, kode, status) VALUES (?, ?, ?)',
      ['MASUK', 'ABSEN_MASUK_SIHADIROH', 'ACTIVE']
    );
    await query.run(
      'INSERT INTO qrcode (jenis, kode, status) VALUES (?, ?, ?)',
      ['PULANG', 'ABSEN_PULANG_SIHADIROH', 'ACTIVE']
    );

    // 6. Seed Announcements
    console.log('📢 Publishing initial head board news...');
    await query.run(
      `INSERT INTO pengumuman (judul, isi, tanggal) VALUES (?, ?, ?)`,
      [
        'Ujian Tengah Semester Ganjil TA 2026/2027',
        'Diberitahukan kepada seluruh siswa kelas X, XI, dan XII bahwa pelaksanaan UTS Ganjil dimulai pada tanggal 15 Juni 2026. Harap bersiap, melunasi administrasi, dan melakukan presensi secara rutin di aplikasi SIHADIROH.',
        '2026-06-10'
      ]
    );
    await query.run(
      `INSERT INTO pengumuman (judul, isi, tanggal) VALUES (?, ?, ?)`,
      [
        'Rapat Koordinasi Dewan Komite Sekolah',
        'Undangan Rapat Dewan Komite bersama Bapak/Ibu Guru & Staff yang akan diselenggarakan besok sore jam 14:00 WIB di Aula Utama membahas evaluasi presensi digital sekolah.',
        '2026-06-11'
      ]
    );

    // 7. Seed Absensi
    console.log('🗓️ Populating initial historical record stats...');
    // Seed some general sample student days for stats counts to matches the minimalist designs!
    // 22 days present, 2 days izin, 1 day sakit, 0 alpha. Let's make it real list:
    const days = [
      { date: '2026-05-11', checkIn: '07:05:12', checkOut: '15:30:00', status: 'Hadir' },
      { date: '2026-05-12', checkIn: '06:58:34', checkOut: '15:35:10', status: 'Hadir' },
      { date: '2026-05-13', checkIn: '07:11:02', checkOut: '15:30:20', status: 'Hadir' },
      { date: '2026-05-14', checkIn: '07:15:30', checkOut: '15:32:45', status: 'Hadir' },
      { date: '2026-05-15', checkIn: null, checkOut: null, status: 'Sakit' }, // Sakit
      { date: '2026-05-18', checkIn: '07:02:15', checkOut: '15:31:00', status: 'Hadir' },
      { date: '2026-05-19', checkIn: '07:08:44', checkOut: '15:34:11', status: 'Hadir' },
      { date: '2026-05-20', checkIn: null, checkOut: null, status: 'Izin' }, // Izin
      { date: '2026-05-21', checkIn: '07:14:09', checkOut: '15:33:02', status: 'Hadir' },
      { date: '2026-05-22', checkIn: '07:01:23', checkOut: '15:30:15', status: 'Hadir' },
      { date: '2026-05-25', checkIn: '07:03:40', checkOut: '15:31:54', status: 'Hadir' },
      { date: '2026-05-26', checkIn: '07:12:11', checkOut: '15:30:00', status: 'Hadir' },
      { date: '2026-05-27', checkIn: '07:05:59', checkOut: '15:36:12', status: 'Hadir' },
      { date: '2026-05-28', checkIn: '06:45:21', checkOut: '15:32:00', status: 'Hadir' },
      { date: '2026-05-29', checkIn: '06:55:04', checkOut: '15:31:18', status: 'Hadir' },
      { date: '2026-06-01', checkIn: '07:04:12', checkOut: '15:30:00', status: 'Hadir' },
      { date: '2026-06-02', checkIn: '07:02:44', checkOut: '15:32:15', status: 'Hadir' },
      { date: '2026-06-03', checkIn: '07:06:51', checkOut: '15:33:10', status: 'Hadir' },
      { date: '2026-06-04', checkIn: '07:10:05', checkOut: '15:30:11', status: 'Hadir' },
      { date: '2026-06-05', checkIn: '06:59:30', checkOut: '15:35:42', status: 'Hadir' },
      { date: '2026-06-08', checkIn: '07:01:12', checkOut: '15:30:00', status: 'Hadir' },
      { date: '2026-06-09', checkIn: '07:05:22', checkOut: '15:35:10', status: 'Hadir' },
      { date: '2026-06-10', checkIn: '07:08:44', checkOut: '15:30:00', status: 'Hadir' }
    ];

    for (const d of days) {
      await query.run(
        `INSERT INTO absensi (user_id, tanggal, jam_masuk, jam_pulang, status) VALUES (?, ?, ?, ?, ?)`,
        [siswaUser.id, d.date, d.checkIn, d.checkOut, d.status]
      );
    }
    
    // Seed and today's entry (Ahmad Fauzi enters early today, June 11)
    await query.run(
      `INSERT INTO absensi (user_id, tanggal, jam_masuk, jam_pulang, status) VALUES (?, ?, ?, ?, ?)`,
      [siswaUser.id, '2026-06-11', '07:12:00', null, 'Hadir']
    );

    // 8. Seed Izin
    console.log('✍️ Inserting leave submissions history...');
    await query.run(
      `INSERT INTO izin (user_id, jenis_izin, tanggal, keterangan, lampiran, status, catatan_admin) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        siswaUser.id,
        'Sakit',
        '2026-05-15',
        'Siswa sakit demam tinggi dan harus istirahat bed rest di rumah sesuai arahan dokter.',
        'surat_sakit_fauzi.jpg',
        'Disetujui',
        'Disetujui. Semoga lekas sembuh, Ahmad.'
      ]
    );

    await query.run(
      `INSERT INTO izin (user_id, jenis_izin, tanggal, keterangan, lampiran, status, catatan_admin) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        siswaUser.id,
        'Izin',
        '2026-05-20',
        'Menghadiri pernikahan kakak kandung di luar kota sehingga tidak dapat mengikuti KBM.',
        'surat_izin_keluarga.jpg',
        'Disetujui',
        'Disetujui. Hati-hati di jalan selama perjalanan.'
      ]
    );

    await query.run(
      `INSERT INTO izin (user_id, jenis_izin, tanggal, keterangan, lampiran, status, catatan_admin) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        siswaUser.id,
        'Izin',
        '2026-06-12',
        'Izin kontrol kesehatan gigi berkala ke klinik dokter gigi spesialis.',
        'janji_klinik_gigi.png',
        'Menunggu',
        null
      ]
    );

    console.log('🎉 Seeding successfully completed! App has high quality mock records.');
  } catch (err) {
    console.error('❌ Seeding process hit an unexpected error:', err.message);
  }
}

// Execute seeder
seed();
