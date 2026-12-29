const express = require('express');
const router = express.Router();
const layananController = require('../controllers/layananController');

router.get('/',         layananController.getAllLayanan);
router.get('/:kode',    layananController.getLayananByKode);
router.post('/',        layananController.createLayanan);
router.put('/:kode',    layananController.updateLayanan);
router.delete('/:kode', layananController.deleteLayanan);
router.post('/bulk',    layananController.bulkCreateLayanan);

module.exports = router;