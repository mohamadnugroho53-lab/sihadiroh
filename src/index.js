const express = require('express');
const cors = require('cors');
const path = require('path');

// Load environment configurations
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { db } = require('../db/connection');

// Import App routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const permitRoutes = require('./routes/permitRoutes');
const infoRoutes = require('./routes/infoRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Application-wide Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Healthcheck API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SIHADIROH API Services are fully operational!',
    serverTime: new Date().toISOString()
  });
});

// Register Core Modules Routes under /api namespace
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/permits', permitRoutes);
app.use('/api/announcements', infoRoutes);

// Fallback for non-matching endpoints
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Endpoint '${req.originalUrl}' tidak ditemukan di server SIHADIROH API.`
  });
});

// Centralized error treatment pipeline
app.use((err, req, res, next) => {
  console.error('💥 Unhandled Runtime Server Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Terjadi kegagalan internal di server. Silakan hubungi tim IT Sekolah.',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Launch server listener
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 SIHADIROH Backend API Server running on port: ${PORT}`);
  console.log(`🔗 Local URL: http://localhost:${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=======================================================`);
});

// Graceful tear-down
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing SQLite connection on Exit processes:', err.message);
    } else {
      console.log('SQLite connection closed gracefully.');
    }
    process.exit(0);
  });
});
