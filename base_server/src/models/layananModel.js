const { dbRun, dbGet, dbAll } = require('../middlewares_helpers/sqlite3_helpers');

/* =============== READ (all) =============== */
const findAllLayanan = async () => {
  // Ubah urutan berdasarkan kode_layanan
  return await dbAll('SELECT * FROM layanan ORDER BY kode_layanan DESC');
};

/* =============== READ (by kode) =============== */
// Nama fungsi diubah dari findLayananById menjadi findLayananByKode
const findLayananByKode = async (kode) => {
  return await dbGet('SELECT * FROM layanan WHERE kode_layanan = ?', [kode]);
};

/* =============== CREATE (Dengan Auto-Generate Kode) =============== */
const createLayanan = async (body) => {
  const tanggal = body.tanggal_registrasi_layanan || new Date().toISOString().split('T')[0];
  const yearPrefix = tanggal.substring(2, 4);
  const prefix = `LY${yearPrefix}`;

  const queryCariUrutan = `
    SELECT kode_layanan 
    FROM layanan 
    WHERE kode_layanan LIKE ? 
    ORDER BY kode_layanan DESC 
    LIMIT 1
  `;
  const resultUrutan = await dbGet(queryCariUrutan, [`${prefix}%`]);

  let nextUrutan = 1;
  if (resultUrutan && resultUrutan.kode_layanan) {
    const urutanTerakhir = parseInt(resultUrutan.kode_layanan.substring(4), 10);
    if (!isNaN(urutanTerakhir)) {
      nextUrutan = urutanTerakhir + 1;
    }
  }

  const kodeBaru = `${prefix}${nextUrutan.toString().padStart(6, '0')}`;

  const query = `
    INSERT INTO layanan (
      kode_layanan, 
      nama_layanan, 
      tanggal_registrasi_layanan, 
      status_layanan, 
      estimasi_pengerjaan_hari, 
      berat_kg, 
      harga_layanan
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const values = [
    kodeBaru, 
    body.nama_layanan,
    body.tanggal_registrasi_layanan,
    body.status_layanan,
    parseInt(body.estimasi_pengerjaan_hari, 10), 
    parseFloat(body.berat_kg),
    parseInt(body.harga_layanan, 10)
  ];

  await dbRun(query, values);
  // Panggil kembali data yang baru dibuat menggunakan kodeBaru, bukan lastID
  return await findLayananByKode(kodeBaru);
};

/* =============== UPDATE =============== */
// Parameter diubah dari id menjadi kode
const updateLayanan = async (kode, body) => {
  const existing = await findLayananByKode(kode);
  if (!existing) return null;

  const query = `
    UPDATE layanan
    SET nama_layanan = ?, 
        tanggal_registrasi_layanan = ?, 
        status_layanan = ?, 
        estimasi_pengerjaan_hari = ?, 
        berat_kg = ?, 
        harga_layanan = ?
    WHERE kode_layanan = ?
  `;
  const values = [
    body.nama_layanan ?? existing.nama_layanan,
    body.tanggal_registrasi_layanan ?? existing.tanggal_registrasi_layanan,
    body.status_layanan ?? existing.status_layanan,
    body.estimasi_pengerjaan_hari !== undefined ? parseInt(body.estimasi_pengerjaan_hari, 10) : existing.estimasi_pengerjaan_hari,
    body.berat_kg !== undefined ? parseFloat(body.berat_kg) : existing.berat_kg,
    body.harga_layanan !== undefined ? parseInt(body.harga_layanan, 10) : existing.harga_layanan,
    kode, // Ganti id menjadi kode
  ];

  await dbRun(query, values);
  return await findLayananByKode(kode);
};

/* =============== DELETE =============== */
// Parameter diubah dari id menjadi kode
const deleteLayanan = async (kode) => {
  const { changes } = await dbRun('DELETE FROM layanan WHERE kode_layanan = ?', [kode]);
  return changes > 0;
};

// =============== BULK CREATE (Opsional) ===============
const bulkCreateLayanan = async (data_layanan) => {
  await dbRun('BEGIN TRANSACTION');
  try {
    const createdLayanan = [];
    
    const tanggal = new Date().toISOString().split('T')[0];
    const prefix = `LY${tanggal.substring(2, 4)}`;
    const resultUrutan = await dbGet(`SELECT kode_layanan FROM layanan WHERE kode_layanan LIKE ? ORDER BY kode_layanan DESC LIMIT 1`, [`${prefix}%`]);
    
    let nextUrutan = 1;
    if (resultUrutan && resultUrutan.kode_layanan) {
      nextUrutan = parseInt(resultUrutan.kode_layanan.substring(4), 10) + 1;
    }

    for (const l of data_layanan) {
      const kodeBaru = `${prefix}${nextUrutan.toString().padStart(6, '0')}`;
      
      await dbRun(
        `INSERT INTO layanan
          (kode_layanan, nama_layanan, tanggal_registrasi_layanan, status_layanan, estimasi_pengerjaan_hari, berat_kg, harga_layanan)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          kodeBaru,
          l.nama_layanan,
          l.tanggal_registrasi_layanan || tanggal,
          l.status_layanan,
          parseInt(l.estimasi_pengerjaan_hari, 10),
          parseFloat(l.berat_kg),
          parseInt(l.harga_layanan, 10)
        ]
      );
      
      // lastID dihapus karena tidak lagi relevan
      createdLayanan.push({
        kode_layanan: kodeBaru,
        ...l,
      });
      nextUrutan++;
    }
    await dbRun('COMMIT');
    return createdLayanan;
  } catch (error) {
    await dbRun('ROLLBACK');
    throw error;
  }
};

module.exports = {
  findAllLayanan,
  findLayananByKode, // Update nama ekspor
  createLayanan,
  updateLayanan,
  deleteLayanan,
  bulkCreateLayanan
};