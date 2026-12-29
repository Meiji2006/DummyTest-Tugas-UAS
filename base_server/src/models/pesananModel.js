const { dbRun, dbGet, dbAll } = require('../middlewares_helpers/sqlite3_helpers');

/* =============== READ (all header beserta rincian detailnya) =============== */
const findAllPesanan = async () => {
  const headers = await dbAll('SELECT * FROM Pesanan_Header ORDER BY kode_pesanan DESC');
  
  // Ambil detail untuk setiap header agar data langsung lengkap
  const pesananLengkap = [];
  for (const h of headers) {
    const details = await dbAll('SELECT * FROM Pesanan_Detail WHERE kode_pesanan = ?', [h.kode_pesanan]);
    pesananLengkap.push({
      ...h,
      detail: details
    });
  }
  return pesananLengkap;
};

/* =============== READ (by kode_pesanan) =============== */
const findPesananByKode = async (kode_pesanan) => {
  const header = await dbGet('SELECT * FROM Pesanan_Header WHERE kode_pesanan = ?', [kode_pesanan]);
  if (!header) return null;

  const detail = await dbAll('SELECT * FROM Pesanan_Detail WHERE kode_pesanan = ?', [kode_pesanan]);
  return {
    ...header,
    detail
  };
};

/* =============== CREATE (Header + Detail dengan Auto-Generate Kode) =============== */
const createPesanan = async (body) => {
  await dbRun('BEGIN TRANSACTION');

  try {
    // 1. Auto-Generate Kode Pesanan (Contoh: PS26000001)
    // PERBAIKAN DATETIME: Ambil hanya bagian tanggal (YYYY-MM-DD) untuk mengambil tahun "26"
    const rawTanggal = body.tanggal_pesanan || new Date().toISOString();
    const hanyaTanggal = rawTanggal.split('T')[0].split(' ')[0]; // Mengantisipasi format YYYY-MM-DD HH:mm atau YYYY-MM-DDTHH:mm
    const yearPrefix = hanyaTanggal.substring(2, 4); // "26"
    const prefix = `PS${yearPrefix}`; // "PS26"

    const queryCariUrutan = `
      SELECT kode_pesanan 
      FROM Pesanan_Header 
      WHERE kode_pesanan LIKE ? 
      ORDER BY kode_pesanan DESC 
      LIMIT 1
    `;
    const resultUrutan = await dbGet(queryCariUrutan, [`${prefix}%`]);

    let nextUrutan = 1;
    if (resultUrutan && resultUrutan.kode_pesanan) {
      const urutanTerakhir = parseInt(resultUrutan.kode_pesanan.substring(4), 10);
      if (!isNaN(urutanTerakhir)) {
        nextUrutan = urutanTerakhir + 1;
      }
    }
    const kodePesananBaru = `${prefix}${nextUrutan.toString().padStart(6, '0')}`;

    // 2. Insert ke Pesanan_Header (Tipe Data DATETIME masuk ke sini)
    const queryHeader = `
      INSERT INTO Pesanan_Header (
        kode_pesanan,
        kode_pelanggan,
        tanggal_pesanan,
        estimasi_selesai,
        catatan_pesanan,
        status_pesanan,
        total_berat_kg,
        total_harga,
        status_pembayaran
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const valuesHeader = [
      kodePesananBaru,
      body.kode_pelanggan,
      rawTanggal, // Menggunakan DATETIME asli tanpa dipotong
      body.estimasi_selesai ?? null,
      body.catatan_pesanan ?? null,
      body.status_pesanan ?? 'Menunggu',
      parseFloat(body.total_berat_kg || 0),
      parseInt(body.total_harga || 0, 10),
      body.status_pembayaran ?? 'Belum Lunas'
    ];

    await dbRun(queryHeader, valuesHeader);

    // 3. Insert ke Pesanan_Detail (jika ada array items/detail layanan yang dikirim)
    const items = body.detail || body.items || [];
    for (const item of items) {
      const queryDetail = `
        INSERT INTO Pesanan_Detail (
          kode_pesanan,
          kode_layanan,
          qty,
          catatan_pemesanan,
          subtotal_harga
        )
        VALUES (?, ?, ?, ?, ?)
      `;
      const valuesDetail = [
        kodePesananBaru,
        item.kode_layanan,
        parseInt(item.qty || 1, 10),
        item.catatan_pemesanan ?? null,
        parseInt(item.subtotal_harga || 0, 10)
      ];
      await dbRun(queryDetail, valuesDetail);
    }

    await dbRun('COMMIT');
    return await findPesananByKode(kodePesananBaru);

  } catch (error) {
    await dbRun('ROLLBACK');
    throw error;
  }
};

/* =============== UPDATE =============== */
const updatePesanan = async (kode_pesanan, body) => {
  const existing = await findPesananByKode(kode_pesanan);
  if (!existing) return null;

  await dbRun('BEGIN TRANSACTION');

  try {
    const queryUpdateHeader = `
      UPDATE Pesanan_Header
      SET kode_pelanggan = ?,
          tanggal_pesanan = ?,
          estimasi_selesai = ?,
          catatan_pesanan = ?,
          status_pesanan = ?,
          total_berat_kg = ?,
          total_harga = ?,
          status_pembayaran = ?
      WHERE kode_pesanan = ?
    `;
    const valuesHeader = [
      body.kode_pelanggan ?? existing.kode_pelanggan,
      body.tanggal_pesanan ?? existing.tanggal_pesanan,
      body.estimasi_selesai ?? existing.estimasi_selesai,
      body.catatan_pesanan !== undefined ? body.catatan_pesanan : existing.catatan_pesanan,
      body.status_pesanan ?? existing.status_pesanan,
      body.total_berat_kg !== undefined ? parseFloat(body.total_berat_kg) : existing.total_berat_kg,
      body.total_harga !== undefined ? parseInt(body.total_harga, 10) : existing.total_harga,
      body.status_pembayaran ?? existing.status_pembayaran,
      kode_pesanan
    ];

    await dbRun(queryUpdateHeader, valuesHeader);

    // Jika ada pembaruan pada item detail
    if (body.detail || body.items) {
      // Hapus detail lama, masukkan detail yang baru
      await dbRun('DELETE FROM Pesanan_Detail WHERE kode_pesanan = ?', [kode_pesanan]);
      
      const items = body.detail || body.items || [];
      for (const item of items) {
        await dbRun(
          `INSERT INTO Pesanan_Detail (kode_pesanan, kode_layanan, qty, catatan_pemesanan, subtotal_harga) VALUES (?, ?, ?, ?, ?)`,
          [
            kode_pesanan,
            item.kode_layanan,
            parseInt(item.qty || 1, 10),
            item.catatan_pemesanan ?? null,
            parseInt(item.subtotal_harga || 0, 10)
          ]
        );
      }
    }

    await dbRun('COMMIT');
    return await findPesananByKode(kode_pesanan);

  } catch (error) {
    await dbRun('ROLLBACK');
    throw error;
  }
};

/* =============== DELETE =============== */
const deletePesanan = async (kode) => {
  // 1. Hapus semua rincian layanan di Pesanan_Detail terlebih dahulu
  await dbRun('DELETE FROM Pesanan_Detail WHERE kode_pesanan = ?', [kode]);

  // 2. Setelah rincian bersih, baru hapus data utama di Pesanan_Header
  const { changes } = await dbRun('DELETE FROM Pesanan_Header WHERE kode_pesanan = ?', [kode]);
  
  return changes > 0;
};

module.exports = {
  findAllPesanan,
  findPesananByKode,
  createPesanan,
  updatePesanan,
  deletePesanan
};