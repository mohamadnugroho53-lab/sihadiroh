# 📡 SIHADIROH API Backend Services

Backend REST API untuk **SIHADIROH** (Sistem Hadir Online) Sekolah. Backend ini dibangun menggunakan **Node.js, Express, dan SQLite** untuk menyediakan endpoint otentikasi multi-peran (Siswa, Guru, Staff, Admin), pencatatan kehadiran QR-code dinamis, permohonan izin/sakit, dan papan pengumuman.

---

## 🛠️ Arsitektur & Teknologi
- **Runtime Environment:** [Node.js](https://nodejs.org/) v16+
- **API Framework:** Express.js
- **Database Engine:** SQLite (menggunakan `sqlite3` dengan wrapper adapter Promise Async/Await)
- **Security & Cryptography:** JWT (JSON Web Tokens) untuk sesi terenkripsi & BcryptJS untuk hashing password aman
- **Pola Arsitektur:** Controller-Route-Middleware (MVC Modular)

---

## 📂 Struktur Folder
```
backend/
├── db/
│   ├── connection.js       # Manajemen koneksi SQLite & wrapper Promise
│   ├── seed.js             # Seeder data awal sekolah
│   └── schema.sql          # SQL Schema (Duplikat dari /schema.sql)
├── src/
│   ├── controllers/
│   │   ├── authController.js        # Sesi & update data pribadi
│   │   ├── adminController.js       # Admin Cabinet (Kelola user, QR, & Izin)
│   │   ├── attendanceController.js  # Pemrosesan sensor QR & rekap absen
│   │   ├── permitController.js      # Pengajuan sakit/izin
│   │   └── infoController.js        # Publikasi pengumuman sekolah
│   ├── middlewares/
│   │   └── authMiddleware.js        # Validasi JWT & proteksi otorisasi peran
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── adminRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── permitRoutes.js
│   │   └── infoRoutes.js
│   └── index.js            # Entrypoint utama server Express
├── package.json            # Konfigurasi dependensi npm
└── .env.example            # Kerangka variabel lingkungan
```

---

## 🚀 Panduan Instalasi & Menjalankan

### 1. Prasyarat
Pastikan Anda memiliki [Node.js](https://nodejs.org/) yang terinstal di komputer Anda.

### 2. Mematangkan File Konfigurasi
Masuk ke direktori `backend`, salin file `.env.example` ke `.env` dan sesuaikan pengaturan Anda:
```bash
cd backend
cp .env.example .env
```

Isi default `.env`:
```env
PORT=3000
JWT_SECRET=superkeysihadirohschoolattendance2026!
DATABASE_FILE=./db/sihadiroh.db
```

### 3. Instalasi Dependensi
Jalankan perintah berikut untuk menginstal semua package yang diperlukan:
```bash
npm install
```

### 4. Inisialisasi Database & Seeder Data
Jalankan perintah seeder untuk membuat tabel database dan mempopulasikan data sampel berkualitas tinggi (akun default, riwayat statistik kehadiran, dsb.):
```bash
npm run seed
```

### 5. Menjalankan Server
- Untuk lingkungan **Produksi**:
  ```bash
  npm start
  ```
- Untuk lingkungan **Pengembangan (Auto-reload)**:
  ```bash
  npm run dev
  ```

Server akan aktif di `http://localhost:3000` dengan endpoint health check di `http://localhost:3000/api/health`.

---

## 🔐 Kredensial Sampel Default (Password Seeder)
Gunakan kredensial berikut setelah menjalankan seeder untuk pengujian login:

| Username | Hak Akses (Role) | Password | Peruntukan Profil |
| :--- | :--- | :--- | :--- |
| `admin` | **SUPER_ADMIN** | `admin` | Administrator Sekolah / Tata Usaha |
| `siswa` | **SISWA** | `siswa` | Ahmad Fauzi (XII RPL 1) |
| `guru` | **GURU** | `guru` | Drs. Mulyono M.T. (Guru Produktif RPL) |
| `staff` | **STAFF** | `staff` | Hartono Wibowo S.Pd. (Staf TU) |

---

## 📡 Daftar Lengkap Endpoint REST API

### 🔑 1. Otentikasi & Profil (Auth Module)
- **`POST /api/auth/login`**
  - Mengirim kredensial username dan password untuk mendapatkan token JWT.
  - Parameter Body: `{ "username": "siswa", "password": "..." }`
- **`GET /api/auth/profile`** `(Bearer Token Required)`
  - Memuat data diri pengguna beserta profil tersemat berdasarkan sub-tab peran (NIS, NIP, atau NIK).
- **`PUT /api/auth/profile`** `(Bearer Token Required)`
  - Memperbarui email, nama, foto, atau alamat pengguna secara dinamis.

### 🏫 2. Layanan Kabinet Admin (Admin-Cabinet Module)
Seluruh rute ini diproteksi ketat hanya untuk pengguna berkartu hak akses **`SUPER_ADMIN`**:
- **`GET /api/admin/users`** `(Admin JWT Required)`
  - Menampilkan daftar semua pengguna beserta data profil lengkapnya.
- **`POST /api/admin/users`** `(Admin JWT Required)`
  - Menambahkan user baru dan langsung memetakan profil pendukung (`siswa`/`guru`/`staff`) secara atomik.
- **`PUT /api/admin/users/:id/status`** `(Admin JWT Required)`
  - Menonaktifkan atau mengaktifkan ulang akun pengguna (`ACTIVE`/`INACTIVE`).
- **`GET /api/admin/qrcodes`** `(Admin JWT Required)`
  - Memperoleh daftar barcode kehadiran sekolah yang terdaftar.
- **`POST /api/admin/qrcodes`** `(Admin JWT Required)`
  - Merilis kode QR absen masuk atau pulang sekolah yang baru.
- **`DELETE /api/admin/qrcodes/:id`** `(Admin JWT Required)`
  - Mengarsipkan atau menghapus kode QR dari daftar validasi absen.
- **`GET /api/admin/permits`** `(Admin JWT Required)`
  - Memantau semua berkas permohonan izin/sakit yang diajukan civitas sekolah.
- **`PUT /api/admin/permits/:id/resolve`** `(Admin JWT Required)`
  - Memproses persetujuan pengajuan (`Disetujui` / `Ditolak`). Pengajuan yang **Disetujui** akan otomatis diduplikasi ke dalam tabel absensi hari tersebut sebagai status `'Izin'` atau `'Sakit'`.

### ⏱️ 3. Sensor Kehadiran QR (Attendance Module)
- **`POST /api/attendance/scan`** `(Bearer Token Required)`
  - Memvalidasi pembacaan kode QR hasil scan kamera.
  - Parameter Body: `{ "code": "ABSEN_MASUK_SIHADIROH" }`
  - Respons otomatis memutuskan log check-in (MASUK) atau check-out (PULANG) sesuai konfigurasi barcode.
- **`GET /api/attendance/my-attendance`** `(Bearer Token Required)`
  - Memperoleh catatan kehadiran log personal pengirim.
- **`GET /api/attendance/today`** `(Bearer Educator/Admin Required)`
  - Memuat audit log daftar kehadiran civitas sekolah pada hari kerja berjalan (hari ini).

### ✍️ 4. Form Sakit & Izin (Permits Module)
- **`POST /api/permits/submit`** `(Bearer Token Required)`
  - Mengirim berkas ketidakhadiran baru ke dewan kesiswaan/kurikulum.
  - Parameter Body: `{ "jenisIzin": "Sakit", "tanggal": "2026-06-12", "keterangan": "Terjangkit flu", "lampiran": "surat.jpg" }`
- **`GET /api/permits/my-permits`** `(Bearer Token Required)`
  - Memantau riwayat & umpan balik persetujuan izin Anda secara berkala.

### 📢 5. Informasi Papan Berita (Announcements Module)
- **`GET /api/announcements`** *(Bebas Akses)*
  - Membaca semua papan maklumat/pengumuman sekolah terupdate.
- **`POST /api/announcements`** `(Admin JWT Required)`
  - Mempublikasikan berita penting sekolah yang baru.
- **`DELETE /api/announcements/:id`** `(Admin JWT Required)`
  - Menghapus lembar pengumuman dari majalah dinding utama digital.

---

## 🛠️ Hubungan dengan Jetpack Compose Room Database (Android Client)
Database SQLite local pada perangkat Android (`Room`) dirancang agar selaras **1-to-1** dengan desain SQL Backend di server:

1. **Entity Mapping:** Skema SQLite di `schema.sql` ini menggunakan penamaan atribut snake_case yang identik dengan schema Room Kotlin (camelCase) saat diparsing melalui format JSON (misalnya `@Entity(tableName = "users")` pada Android memetakan langsung ke tabel `users` di Postgres/MySQL/SQLite).
2. **Synchronization Strategy:** Android client dapat dengan mudah dihubungkan menggunakan library `Retrofit2` untuk menyinkronkan data offline di Room ke server REST API ini ketika jaringan aktif.
