const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const dbFile = process.env.DATABASE_FILE || './db/sihadiroh.db';
const dbPath = path.isAbsolute(dbFile) ? dbFile : path.resolve(__dirname, '..', dbFile);

// Ensure DB directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Failed to connect to SQLite Database:', err.message);
  } else {
    console.log(`✅ Connected to SQLite database at: ${dbPath}`);
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON;');
    
    // Check if tables exist, otherwise run schema automatically
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, row) => {
      if (err) {
        console.error('❌ Error checking database status:', err);
      } else if (!row) {
        console.log('🔄 Database tables not found. Initializing schema dynamically...');
        try {
          const schemaPath = path.join(__dirname, 'schema.sql');
          const schema = fs.readFileSync(schemaPath, 'utf-8');
          db.exec(schema, (schemaErr) => {
            if (schemaErr) {
              console.error('❌ Failed to initialize database schema:', schemaErr.message);
            } else {
              console.log('🎉 Database schema successfully initialized. Feel free to run "npm run seed" now.');
            }
          });
        } catch (fileErr) {
          console.error('❌ Failed to read schema.sql for auto-initialization:', fileErr.message);
        }
      }
    });
  }
});

// Helper wrappers for async/await promise execution
const query = {
  get: (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  }),
  all: (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  }),
  run: (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  }),
  exec: (sql) => new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  })
};

module.exports = { db, query };
