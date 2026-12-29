const express = require('express');
const router = express.Router();
const pesananController = require('../controllers/pesananController');

// Rute CRUD standar untuk Pesanan (Header + Detail)
router.get('/',        pesananController.getAllPesanan);
router.get('/:kode',   pesananController.getPesananByKode); // Menggunakan parameter :kode
router.post('/',       pesananController.createPesanan);
router.put('/:kode',   pesananController.updatePesanan);    // Menggunakan parameter :kode
router.delete('/:kode',pesananController.deletePesanan);    // Menggunakan parameter :kode

module.exports = router;