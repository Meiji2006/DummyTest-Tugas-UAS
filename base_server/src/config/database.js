const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../../database.sqlite');
const initSQL = fs.readFileSync(
  path.join(__dirname, '../sql_scripts/init.sql'),
  'utf8'
);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Gagal konek SQLite:', err.message);
    process.exit(1);
  }
  console.log('✅ Terhubung ke SQLite:', dbPath);

  // ========================================================
  // MENGAKTIFKAN FOREIGN KEY AGAR CASCADE BERFUNGSI
  // ========================================================
  db.run("PRAGMA foreign_keys = ON;", (pragmaErr) => {
    if (pragmaErr) {
      console.error("❌ Gagal mengaktifkan foreign keys:", pragmaErr.message);
    } else {
      console.log("✅ Foreign keys (CASCADE) berhasil diaktifkan.");
    }
  });
});



const initializeDatabase = () => 
  new Promise((resolve, reject)=>{
    db.exec(initSQL, (err)=>{
      if (err) reject(err);
      else resolve();
    });
  });


module.exports = { db, initializeDatabase };