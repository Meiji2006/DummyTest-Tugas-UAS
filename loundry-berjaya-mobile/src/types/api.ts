export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string | null;
}

export interface Pelanggan {
  kode_pelanggan: string;
  nama_pelanggan: string;
  tanggal_registrasi_pelanggan: string;
  email_pelanggan: string | null;
  nomor_telepon_pelanggan: string;
  alamat_pelanggan: string | null;
}

export interface CreatePelangganPayload {
  nama_pelanggan: string;
  tanggal_registrasi_pelanggan: string;
  email_pelanggan?: string | null;
  nomor_telepon_pelanggan: string;
  alamat_pelanggan?: string | null;
}

export type UpdatePelangganPayload = Partial<CreatePelangganPayload>;

export interface Layanan {
  kode_layanan: string;
  nama_layanan: string;
  tanggal_registrasi_layanan: string;
  status_layanan: string;
  estimasi_pengerjaan_hari: number;
  berat_kg: number;
  harga_layanan: number;
}

export interface PesananDetail {
  kode_pesanan?: string;
  kode_layanan: string;
  qty: number;
  catatan_pemesanan?: string | null;
  subtotal_harga: number;
}

export interface Pesanan {
  kode_pesanan: string;
  kode_pelanggan: string;
  tanggal_pesanan: string;
  estimasi_selesai: string | null;
  catatan_pesanan: string | null;
  status_pesanan: string;
  total_berat_kg: number;
  total_harga: number;
  status_pembayaran: string;
  detail?: PesananDetail[];
}

export interface CreatePesananPayload {
  kode_pelanggan: string;
  tanggal_pesanan: string;
  estimasi_selesai?: string | null;
  catatan_pesanan?: string | null;
  status_pesanan?: string;
  total_berat_kg: number;
  total_harga: number;
  status_pembayaran?: string;
  detail: PesananDetail[];
}
