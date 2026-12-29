const express = require('express');
const router = express.Router();
const pelangganController = require('../controllers/pelangganController');

router.get('/',         pelangganController.getAllPelanggan);
router.get('/:kode',    pelangganController.getPelangganByKode);
router.post('/',        pelangganController.createPelanggan);
router.put('/:kode',    pelangganController.updatePelanggan);
router.delete('/:kode', pelangganController.deletePelanggan);

// testpurpose
router.post('/bulk',    pelangganController.bulkCreatePelanggan);

module.exports = router;