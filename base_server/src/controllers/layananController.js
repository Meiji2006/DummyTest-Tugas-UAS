const layananModel = require('../models/layananModel');

/* =========================================================
 *  Helper: standard response biar konsisten
 * ========================================================= */
const success = (res, code, message, data = null) =>
  res.status(code).json({ success: true, message, data });

const fail = (res, code, message, error = null) =>
  res.status(code).json({ success: false, message, error });

/* =========================================================
 *  GET /api/layanan — semua layanan
 * ========================================================= */
const getAllLayanan = async (req, res) => {
  try {
    const layanan = await layananModel.findAllLayanan();
    success(res, 200, 'Berhasil mengambil semua data layanan', layanan);
  } catch (error) {
    console.error('[getAllLayanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  GET /api/layanan/:kode — satu layanan
 * ========================================================= */
const getLayananByKode = async (req, res) => {
  try {
    const layanan = await layananModel.findLayananByKode(req.params.kode); 
    if (!layanan) return fail(res, 404, 'Layanan tidak ditemukan');
    success(res, 200, 'Berhasil mengambil data layanan', layanan);
  } catch (error) {
    console.error('[getLayananByKode]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  POST /api/layanan — buat layanan baru
 * ========================================================= */
const createLayanan = async (req, res) => {
  try {
    const { nama_layanan, berat_kg, harga_layanan, estimasi_pengerjaan_hari } = req.body;

    // PERBAIKAN: Validasi kode_layanan dihapus karena model akan membuatkannya otomatis

    if (!nama_layanan || nama_layanan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'nama_layanan wajib diisi');
    }
    if (berat_kg === undefined || berat_kg === null || berat_kg === '') {
      return fail(res, 400, 'Validasi gagal', 'berat_kg wajib diisi');
    }
    if (harga_layanan === undefined || harga_layanan === null || harga_layanan === '') {
      return fail(res, 400, 'Validasi gagal', 'harga_layanan wajib diisi');
    }
    if (estimasi_pengerjaan_hari === undefined || estimasi_pengerjaan_hari === null || estimasi_pengerjaan_hari === '') {
      return fail(res, 400, 'Validasi gagal', 'estimasi_pengerjaan_hari wajib diisi');
    }

    const created = await layananModel.createLayanan(req.body);
    success(res, 201, 'Layanan berhasil ditambahkan', created);
  } catch (error) {
    console.error('[createLayanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  PUT /api/layanan/:kode — update layanan
 * ========================================================= */
const updateLayanan = async (req, res) => {
  try {
    const { kode } = req.params;

    if (req.body.nama_layanan !== undefined && req.body.nama_layanan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'nama_layanan tidak boleh kosong');
    }

    const updated = await layananModel.updateLayanan(kode, req.body);
    if (!updated) return fail(res, 404, 'Layanan tidak ditemukan');

    success(res, 200, 'Data layanan berhasil diupdate', updated);
  } catch (error) {
    console.error('[updateLayanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  DELETE /api/layanan/:kode — hapus layanan
 * ========================================================= */
const deleteLayanan = async (req, res) => {
  try {
    const deleted = await layananModel.deleteLayanan(req.params.kode); 
    if (!deleted) return fail(res, 404, 'Layanan tidak ditemukan');

    success(res, 200, 'Layanan berhasil dihapus');
  } catch (error) {
    console.error('[deleteLayanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  POST /api/layanan/bulk — tambah banyak layanan
 * ========================================================= */
const bulkCreateLayanan = async (req, res) => {
  try {
    const { data_layanan } = req.body;

    if (!Array.isArray(data_layanan) || data_layanan.length === 0) {
      return fail(res, 400, 'Validasi gagal', 'data_layanan harus berupa array yang tidak kosong');
    }

    for (const [index, l] of data_layanan.entries()) {
      // PERBAIKAN: Validasi kode_layanan dihapus di sini juga
      if (!l.nama_layanan || l.nama_layanan.trim() === '') {
        return fail(res, 400, 'Validasi gagal', `data_layanan[${index}].nama_layanan wajib diisi`);
      }
      if (l.berat_kg === undefined || l.berat_kg === null || l.berat_kg === '') {
        return fail(res, 400, 'Validasi gagal', `data_layanan[${index}].berat_kg wajib diisi`);
      }
      if (l.harga_layanan === undefined || l.harga_layanan === null || l.harga_layanan === '') {
        return fail(res, 400, 'Validasi gagal', `data_layanan[${index}].harga_layanan wajib diisi`);
      }
      if (l.estimasi_pengerjaan_hari === undefined || l.estimasi_pengerjaan_hari === null || l.estimasi_pengerjaan_hari === '') {
        return fail(res, 400, 'Validasi gagal', `data_layanan[${index}].estimasi_pengerjaan_hari wajib diisi`);
      }
    }

    const created = await layananModel.bulkCreateLayanan(data_layanan);
    success(res, 201, `${created.length} layanan berhasil ditambahkan`, created);
  } catch (error) {
    console.error('[bulkCreateLayanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

module.exports = {
  getAllLayanan,
  getLayananByKode,
  createLayanan,
  updateLayanan,
  deleteLayanan,
  bulkCreateLayanan
};