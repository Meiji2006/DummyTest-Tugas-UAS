const pelangganModel = require('../models/pelangganModel');

/* =========================================================
 *  Helper: standard response biar konsisten
 * ========================================================= */
const success = (res, code, message, data = null) =>
  res.status(code).json({ success: true, message, data });

const fail = (res, code, message, error = null) =>
  res.status(code).json({ success: false, message, error });

/* =========================================================
 *  GET /api/pelanggan — semua pelanggan
 * ========================================================= */
const getAllPelanggan = async (req, res) => {
  try {
    const pelanggan = await pelangganModel.findAllPelanggan();
    success(res, 200, 'Berhasil mengambil semua data pelanggan', pelanggan);
  } catch (error) {
    console.error('[getAllPelanggan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  GET /api/pelanggan/:kode — satu pelanggan
 * ========================================================= */
const getPelangganByKode = async (req, res) => {
  try {
    // Menggunakan parameter kode sesuai dengan Primary Key baru
    const pelanggan = await pelangganModel.findPelangganByKode(req.params.kode);
    if (!pelanggan) return fail(res, 404, 'Pelanggan tidak ditemukan');
    success(res, 200, 'Berhasil mengambil data pelanggan', pelanggan);
  } catch (error) {
    console.error('[getPelangganByKode]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  POST /api/pelanggan — buat pelanggan baru
 * ========================================================= */
const createPelanggan = async (req, res) => {
  try {
    const { nama_pelanggan, nomor_telepon_pelanggan } = req.body;

    // Validasi field yang NOT NULL di database
    if (!nama_pelanggan || nama_pelanggan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'nama_pelanggan wajib diisi');
    }
    if (!nomor_telepon_pelanggan || nomor_telepon_pelanggan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'nomor_telepon_pelanggan wajib diisi');
    }

    const created = await pelangganModel.createPelanggan(req.body);
    success(res, 201, 'Pelanggan berhasil ditambahkan', created);
  } catch (error) {
    console.error('[createPelanggan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  PUT /api/pelanggan/:kode — update pelanggan
 * ========================================================= */
const updatePelanggan = async (req, res) => {
  try {
    const { kode } = req.params; // Menggunakan kode

    // Validasi jika user mengirim nama kosong saat update
    if (req.body.nama_pelanggan !== undefined && req.body.nama_pelanggan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'nama_pelanggan tidak boleh kosong');
    }

    const updated = await pelangganModel.updatePelanggan(kode, req.body);
    if (!updated) return fail(res, 404, 'Pelanggan tidak ditemukan');

    success(res, 200, 'Data pelanggan berhasil diupdate', updated);
  } catch (error) {
    console.error('[updatePelanggan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  DELETE /api/pelanggan/:kode — hapus pelanggan
 * ========================================================= */
const deletePelanggan = async (req, res) => {
  try {
    const deleted = await pelangganModel.deletePelanggan(req.params.kode); // Menggunakan kode
    if (!deleted) return fail(res, 404, 'Pelanggan tidak ditemukan');

    success(res, 200, 'Pelanggan berhasil dihapus');
  } catch (error) {
    console.error('[deletePelanggan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  POST /api/pelanggan/bulk — tambah banyak pelanggan
 * ========================================================= */
const bulkCreatePelanggan = async (req, res) => {
  try {
    const { data_pelanggan } = req.body;

    if (!Array.isArray(data_pelanggan) || data_pelanggan.length === 0) {
      return fail(res, 400, 'Validasi gagal', 'data_pelanggan harus berupa array yang tidak kosong');
    }

    // Loop untuk validasi masing-masing data
    for (const [index, p] of data_pelanggan.entries()) {
      if (!p.nama_pelanggan || p.nama_pelanggan.trim() === '') {
        return fail(res, 400, 'Validasi gagal', `data_pelanggan[${index}].nama_pelanggan wajib diisi`);
      }
      if (!p.nomor_telepon_pelanggan || p.nomor_telepon_pelanggan.trim() === '') {
        return fail(res, 400, 'Validasi gagal', `data_pelanggan[${index}].nomor_telepon_pelanggan wajib diisi`);
      }
    }

    const created = await pelangganModel.bulkCreatePelanggan(data_pelanggan);
    success(res, 201, `${created.length} pelanggan berhasil ditambahkan`, created);
  } catch (error) {
    console.error('[bulkCreatePelanggan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

// Pastikan nama export disesuaikan dengan perubahan fungsi getPelangganByKode
module.exports = {
  getAllPelanggan,
  getPelangganByKode,
  createPelanggan,
  updatePelanggan,
  deletePelanggan,
  bulkCreatePelanggan
};