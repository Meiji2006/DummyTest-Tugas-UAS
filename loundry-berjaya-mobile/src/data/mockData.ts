export type Service = {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  duration: string;
  icon: string;
  color: string;
};

// Data contoh untuk menampilkan UI. Ganti dengan data dari API ketika integrasi backend dilakukan.
export const services: Service[] = [
  { id: 'LY26000001', name: 'Cuci Reguler', description: 'Cuci dan keringkan pakaian sehari-hari.', price: 7000, unit: 'kg', duration: '2–3 hari', icon: 'shirt-outline', color: '#E7F1FF' },
  { id: 'LY26000002', name: 'Cuci Express', description: 'Pilihan praktis untuk pakaian yang dibutuhkan lebih cepat.', price: 12000, unit: 'kg', duration: '1 hari', icon: 'flash-outline', color: '#FFF2DF' },
  { id: 'LY26000003', name: 'Setrika', description: 'Pakaian disetrika rapi dan siap digunakan.', price: 5000, unit: 'kg', duration: '1–2 hari', icon: 'sunny-outline', color: '#F0EAFE' },
];

export const sampleOrders = [
  { id: 'PS26000012', service: 'Cuci Reguler', date: '27 Desember 2026', estimate: '29 Desember 2026', weight: '3 kg', total: 21000, status: 'Diproses', payment: 'Belum Lunas' },
  { id: 'PS26000008', service: 'Cuci Express', date: '20 Desember 2026', estimate: '21 Desember 2026', weight: '2 kg', total: 24000, status: 'Selesai', payment: 'Lunas' },
];
