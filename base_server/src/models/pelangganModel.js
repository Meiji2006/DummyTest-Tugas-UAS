const { dbRun, dbGet, dbAll } = require('../middlewares_helpers/sqlite3_helpers');

/* =============== READ (all) =============== */
const findAllPelanggan = async () => {
  // Mengurutkan berdasarkan kode_pelanggan terbaru
  return await dbAll('SELECT * FROM pelanggan ORDER BY kode_pelanggan DESC');
};

/* =============== READ (by kode) =============== */
const findPelangganByKode = async (kode) => {
  // Mencari data menggunakan kolom kode_pelanggan
  return await dbGet('SELECT * FROM pelanggan WHERE kode_pelanggan = ?', [kode]);
};

/* =============== CREATE (Dengan Auto-Generate Kode) =============== */
const createPelanggan = async (body) => {
  // 1. Dapatkan 2 digit tahun dari tanggal registrasi (misal "2026-11-04" -> "26")
  const tanggal = body.tanggal_registrasi_pelanggan || new Date().toISOString().split('T')[0];
  const yearPrefix = tanggal.substring(2, 4);
  const prefix = `PL${yearPrefix}`; // Menjadi "PL26"

  // 2. Cari kode terakhir di tahun tersebut di database
  const queryCariUrutan = `
    SELECT kode_pelanggan 
    FROM pelanggan 
    WHERE kode_pelanggan LIKE ? 
    ORDER BY kode_pelanggan DESC 
    LIMIT 1
  `;
  const resultUrutan = await dbGet(queryCariUrutan, [`${prefix}%`]);

  // 3. Menghitung urutan selanjutnya
  let nextUrutan = 1;
  if (resultUrutan && resultUrutan.kode_pelanggan) {
    // Potong 4 karakter di depan ("PL26"), ambil sisanya (misal "000005"), ubah ke angka
    const urutanTerakhir = parseInt(resultUrutan.kode_pelanggan.substring(4), 10);
    if (!isNaN(urutanTerakhir)) {
      nextUrutan = urutanTerakhir + 1;
    }
  }

  // 4. Gabungkan menjadi format akhir (contoh: PL26000006)
  const kodeBaru = `${prefix}${nextUrutan.toString().padStart(6, '0')}`;

  // 5. Proses INSERT ke database
  const query = `
    INSERT INTO pelanggan (
      kode_pelanggan, 
      nama_pelanggan, 
      tanggal_registrasi_pelanggan, 
      email_pelanggan, 
      nomor_telepon_pelanggan, 
      alamat_pelanggan
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const values = [
    kodeBaru, // <== Menggunakan kode yang baru saja diracik oleh sistem
    body.nama_pelanggan,
    body.tanggal_registrasi_pelanggan,
    body.email_pelanggan ?? null,
    body.nomor_telepon_pelanggan,
    body.alamat_pelanggan ?? null
  ];

  // Eksekusi query dan kembalikan data yang baru dibuat dengan memanggil kodeBaru (bukan lastID)
  await dbRun(query, values);
  return await findPelangganByKode(kodeBaru);
};

/* =============== UPDATE =============== */
const updatePelanggan = async (kode, body) => {
  const existing = await findPelangganByKode(kode);
  if (!existing) return null;

  const query = `
    UPDATE pelanggan
    SET nama_pelanggan = ?, 
        tanggal_registrasi_pelanggan = ?, 
        email_pelanggan = ?, 
        nomor_telepon_pelanggan = ?, 
        alamat_pelanggan = ?
    WHERE kode_pelanggan = ?
  `;
  const values = [
    body.nama_pelanggan ?? existing.nama_pelanggan,
    body.tanggal_registrasi_pelanggan ?? existing.tanggal_registrasi_pelanggan,
    body.email_pelanggan !== undefined ? body.email_pelanggan : existing.email_pelanggan,
    body.nomor_telepon_pelanggan ?? existing.nomor_telepon_pelanggan,
    body.alamat_pelanggan !== undefined ? body.alamat_pelanggan : existing.alamat_pelanggan,
    kode, 
  ];

  await dbRun(query, values);
  return await findPelangganByKode(kode);
};

/* =============== DELETE =============== */
const deletePelanggan = async (kode) => {
  const { changes } = await dbRun('DELETE FROM pelanggan WHERE kode_pelanggan = ?', [kode]);
  return changes > 0;
};

// =============== BULK CREATE (Opsional) ===============
const bulkCreatePelanggan = async (data_pelanggan) => {
  await dbRun('BEGIN TRANSACTION');

  try {
    const createdPelanggan = [];

    // Jika menggunakan fitur ini, idealnya kode juga di-generate di sini.
    // Untuk keamanan transaksi banyak, kita hitung urutan awal.
    const tanggal = new Date().toISOString().split('T')[0];
    const prefix = `PL${tanggal.substring(2, 4)}`;
    const resultUrutan = await dbGet(`SELECT kode_pelanggan FROM pelanggan WHERE kode_pelanggan LIKE ? ORDER BY kode_pelanggan DESC LIMIT 1`, [`${prefix}%`]);
    
    let nextUrutan = 1;
    if (resultUrutan && resultUrutan.kode_pelanggan) {
      nextUrutan = parseInt(resultUrutan.kode_pelanggan.substring(4), 10) + 1;
    }

    for (const p of data_pelanggan) {
      const kodeBaru = `${prefix}${nextUrutan.toString().padStart(6, '0')}`;
      
      await dbRun(
        `INSERT INTO pelanggan
          (kode_pelanggan, nama_pelanggan, tanggal_registrasi_pelanggan, email_pelanggan, nomor_telepon_pelanggan, alamat_pelanggan)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          kodeBaru, // Menggunakan kode yang di-generate
          p.nama_pelanggan,
          p.tanggal_registrasi_pelanggan || tanggal,
          p.email_pelanggan ?? null,
          p.nomor_telepon_pelanggan,
          p.alamat_pelanggan ?? null,
        ]
      );

      createdPelanggan.push({
        kode_pelanggan: kodeBaru, // Mengembalikan kode, bukan lastID
        ...p,
      });
      
      nextUrutan++; // Tambah urutan untuk data selanjutnya di dalam loop
    }

    await dbRun('COMMIT');
    return createdPelanggan;
  } catch (error) {
    await dbRun('ROLLBACK');
    throw error;
  }
};

module.exports = {
  findAllPelanggan,
  findPelangganByKode,
  createPelanggan,
  updatePelanggan,
  deletePelanggan,
  bulkCreatePelanggan
};