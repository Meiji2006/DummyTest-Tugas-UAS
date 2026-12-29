require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./src/config/database');
const testRoutes =  require('./src/routes/test')
const pelangganRoutes = require('./src/routes/pelangganRoutes');
const layananRoutes = require('./src/routes/layananRoutes');
const pesananRoutes = require('./src/routes/pesananRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

/* Middleware */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* Root route */
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Product API is running',
    endpoints: {
      'GET    /api/pesanan':      'Ambil semua pesanan',
      'GET    /api/pesanan/:id':  'Ambil pesanan by kode',
      'POST   /api/pesanan':      'Buat pesanan baru',
      'PUT    /api/pesanan/:id':  'Update pesanan',
      'DELETE /api/pesanan/:id':  'Hapus pesanan',
    },
  });
});

/* Routes */
app.use('/api/test', testRoutes)
app.use('/api/pelanggan', pelangganRoutes);
app.use('/api/layanan', layananRoutes);
app.use('/api/pesanan', pesananRoutes);

/* 404 */
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

/* Start */
(async () => {
  await initializeDatabase();
  app.listen(PORT, () => {
    console.log(`🚀 Server: http://localhost:${PORT}`);
  });
})();