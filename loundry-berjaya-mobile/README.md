# Loundry Berjaya Mobile

UI mobile pelanggan menggunakan React Native + Expo + TypeScript, mengikuti pola navigasi project contoh dosen (Native Stack + Bottom Tabs).

## Menjalankan project

1. Pastikan Node.js sudah terpasang.
2. Buka folder `LoundryBerjaya-Mobile` di VS Code.
3. Jalankan:

   ```bash
   npm install
   npx expo start
   ```

4. Tekan `a` untuk Android Emulator atau scan QR melalui Expo Go jika versi Expo Go perangkat mendukung SDK project.

## Halaman

- Login dan Register
- Beranda
- Detail Layanan
- Form Pemesanan
- Pesanan Saya (filter Semua/Diproses/Selesai)
- Detail Pesanan (timeline status)
- Profil

## Catatan penting

Project ini adalah tahap UI/prototype. Tombol login, registrasi, dan kirim pesanan masih menggunakan simulasi lokal. Data layanan dan pesanan pada `src/data/mockData.ts` adalah data contoh, bukan data yang diambil dari database. Integrasi API ke backend Express/SQLite kalian dilakukan setelah UI disetujui.

## Struktur

```
App.tsx
index.ts
src/
  components/UI.tsx
  data/mockData.ts
  screens/AuthScreens.tsx
  screens/HomeScreen.tsx
  screens/CustomerScreens.tsx
  types/navigation.ts
```
