const pesananModel = require('../models/pesananModel');

/* =========================================================
 *  Helper: standard response biar konsisten
 * ========================================================= */
const success = (res, code, message, data = null) =>
  res.status(code).json({ success: true, message, data });

const fail = (res, code, message, error = null) =>
  res.status(code).json({ success: false, message, error });

/* =========================================================
 *  GET /api/pesanan — semua pesanan (beserta rincian detail)
 * ========================================================= */
const getAllPesanan = async (req, res) => {
  try {
    const pesanan = await pesananModel.findAllPesanan();
    success(res, 200, 'Berhasil mengambil semua data pesanan', pesanan);
  } catch (error) {
    console.error('[getAllPesanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  GET /api/pesanan/:kode — satu pesanan berdasarkan kode
 * ========================================================= */
const getPesananByKode = async (req, res) => {
  try {
    const pesanan = await pesananModel.findPesananByKode(req.params.kode);
    if (!pesanan) return fail(res, 404, 'Pesanan tidak ditemukan');
    success(res, 200, 'Berhasil mengambil data pesanan', pesanan);
  } catch (error) {
    console.error('[getPesananByKode]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  POST /api/pesanan — buat pesanan baru (Header + Detail)
 * ========================================================= */
const createPesanan = async (req, res) => {
  try {
    const { kode_pelanggan, total_berat_kg, total_harga } = req.body;

    // Validasi field utama pada Header
    if (!kode_pelanggan || kode_pelanggan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'kode_pelanggan wajib diisi');
    }
    if (total_berat_kg === undefined || total_berat_kg === null || total_berat_kg === '') {
      return fail(res, 400, 'Validasi gagal', 'total_berat_kg wajib diisi');
    }
    if (total_harga === undefined || total_harga === null || total_harga === '') {
      return fail(res, 400, 'Validasi gagal', 'total_harga wajib diisi');
    }

    const created = await pesananModel.createPesanan(req.body);
    success(res, 201, 'Pesanan berhasil dibuat', created);
  } catch (error) {
    console.error('[createPesanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  PUT /api/pesanan/:kode — update pesanan
 * ========================================================= */
const updatePesanan = async (req, res) => {
  try {
    const { kode } = req.params;

    if (req.body.kode_pelanggan !== undefined && req.body.kode_pelanggan.trim() === '') {
      return fail(res, 400, 'Validasi gagal', 'kode_pelanggan tidak boleh kosong');
    }

    const updated = await pesananModel.updatePesanan(kode, req.body);
    if (!updated) return fail(res, 404, 'Pesanan tidak ditemukan');

    success(res, 200, 'Data pesanan berhasil diupdate', updated);
  } catch (error) {
    console.error('[updatePesanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

/* =========================================================
 *  DELETE /api/pesanan/:kode — hapus pesanan
 * ========================================================= */
const deletePesanan = async (req, res) => {
  try {
    const deleted = await pesananModel.deletePesanan(req.params.kode);
    if (!deleted) return fail(res, 404, 'Pesanan tidak ditemukan');

    success(res, 200, 'Pesanan berhasil dihapus');
  } catch (error) {
    console.error('[deletePesanan]', error);
    fail(res, 500, 'Server Error', error.message);
  }
};

module.exports = {
  getAllPesanan,
  getPesananByKode,
  createPesanan,
  updatePesanan,
  deletePesanan
};