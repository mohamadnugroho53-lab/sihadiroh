-- ==========================================
-- SIHADIROH DATABASE SCHEMA
-- Multi-Role QR Attendance System
-- Compatible with SQLite, MySQL, and PostgreSQL
-- ==========================================

PRAGMA foreign_keys = ON;

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'SISWA', 'GURU', 'STAFF')),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. SISWA (STUDENTS) TABLE
CREATE TABLE IF NOT EXISTS siswa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    nis VARCHAR(20) NOT NULL UNIQUE,
    nama VARCHAR(150) NOT NULL,
    foto TEXT DEFAULT NULL,
    tempat_lahir VARCHAR(100) NOT NULL,
    tanggal_lahir DATE NOT NULL,
    kelas VARCHAR(20) NOT NULL,
    jurusan VARCHAR(50) NOT NULL,
    alamat TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. GURU (TEACHERS) TABLE
CREATE TABLE IF NOT EXISTS guru (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    nip VARCHAR(30) NOT NULL UNIQUE,
    nama VARCHAR(150) NOT NULL,
    foto TEXT DEFAULT NULL,
    tempat_lahir VARCHAR(100) NOT NULL,
    tanggal_lahir DATE NOT NULL,
    jabatan VARCHAR(100) NOT NULL,
    alamat TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. STAFF (EMPLOYEES) TABLE
CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    nik VARCHAR(30) NOT NULL UNIQUE,
    nama VARCHAR(150) NOT NULL,
    foto TEXT DEFAULT NULL,
    tempat_lahir VARCHAR(100) NOT NULL,
    tanggal_lahir DATE NOT NULL,
    jabatan VARCHAR(100) NOT NULL,
    alamat TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. QRCODE TABLE
CREATE TABLE IF NOT EXISTS qrcode (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jenis VARCHAR(15) NOT NULL CHECK (jenis IN ('MASUK', 'PULANG')),
    kode VARCHAR(100) NOT NULL UNIQUE,
    status VARCHAR(15) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

-- 6. ABSENSI (ATTENDANCE) TABLE
CREATE TABLE IF NOT EXISTS absensi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    tanggal DATE NOT NULL,
    jam_masuk TIME DEFAULT NULL,
    jam_pulang TIME DEFAULT NULL,
    status VARCHAR(15) NOT NULL DEFAULT 'Alpha' CHECK (status IN ('Hadir', 'Izin', 'Sakit', 'Alpha')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (user_id, tanggal)
);

-- 7. IZIN (LEAVE REQUEStS) TABLE
CREATE TABLE IF NOT EXISTS izin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    jenis_izin VARCHAR(15) NOT NULL CHECK (jenis_izin IN ('Sakit', 'Izin', 'Dinas')),
    tanggal DATE NOT NULL,
    keterangan TEXT NOT NULL,
    lampiran TEXT DEFAULT NULL,
    status VARCHAR(15) NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Disetujui', 'Ditolak')),
    catatan_admin TEXT DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. PENGUMUMAN (ANNOUNCEMENTS) TABLE
CREATE TABLE IF NOT EXISTS pengumuman (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    judul VARCHAR(200) NOT NULL,
    isi TEXT NOT NULL,
    tanggal DATE DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_siswa_user_id ON siswa(user_id);
CREATE INDEX IF NOT EXISTS idx_guru_user_id ON guru(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_user_id ON staff(user_id);
CREATE INDEX IF NOT EXISTS idx_absensi_composite ON absensi(user_id, tanggal);
CREATE INDEX IF NOT EXISTS idx_izin_user_id ON izin(user_id);
CREATE INDEX IF NOT EXISTS idx_qrcode_kode ON qrcode(kode);
