import apiClient, { BASE_URL } from '../api/apiClient';
import {
  ApiResponse,
  CreatePelangganPayload,
  CreatePesananPayload,
  Layanan,
  Pelanggan,
  Pesanan,
  UpdatePelangganPayload,
} from '../types/api';

function extractErrorMessage(error: any): string {
  if (error?.response?.data) {
    const data = error.response.data;
    return data.error || data.message || `Permintaan gagal (${error.response.status})`;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Koneksi ke server melebihi batas waktu. Pastikan server aktif.';
  }
  if (error?.message === 'Network Error') {
    return `Tidak dapat terhubung ke server (${BASE_URL}).`;
  }
  return error?.message || 'Terjadi kesalahan saat menghubungi server.';
}

async function handleRequest<T>(promise: Promise<{ status: number; data: ApiResponse<T> }>): Promise<T> {
  try {
    const response = await promise;
    if (!response.data || !response.data.success) {
      throw new Error(response.data?.error || response.data?.message || 'Permintaan gagal');
    }
    return response.data.data;
  } catch (error: any) {
    console.error('Error Fetch API:', error?.message);
    throw new Error(extractErrorMessage(error));
  }
}

export const pelangganApi = {
  getAll: () => handleRequest<Pelanggan[]>(apiClient.get('/pelanggan')),
  getByKode: (kode: string) =>
    handleRequest<Pelanggan>(apiClient.get(`/pelanggan/${encodeURIComponent(kode)}`)),
  create: (payload: CreatePelangganPayload) =>
    handleRequest<Pelanggan>(apiClient.post('/pelanggan', payload)),
  update: (kode: string, payload: UpdatePelangganPayload) =>
    handleRequest<Pelanggan>(apiClient.put(`/pelanggan/${encodeURIComponent(kode)}`, payload)),
};

export const layananApi = {
  getAll: () => handleRequest<Layanan[]>(apiClient.get('/layanan')),
  getByKode: (kode: string) =>
    handleRequest<Layanan>(apiClient.get(`/layanan/${encodeURIComponent(kode)}`)),
};

export const pesananApi = {
  getAll: () => handleRequest<Pesanan[]>(apiClient.get('/pesanan')),
  getByKode: (kode: string) =>
    handleRequest<Pesanan>(apiClient.get(`/pesanan/${encodeURIComponent(kode)}`)),
  create: (payload: CreatePesananPayload) =>
    handleRequest<Pesanan>(apiClient.post('/pesanan', payload)),
};

export function formatDateTimeForServer(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateForServer(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDisplayDate(raw?: string | null): string {
  if (!raw) return '-';
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
  const parsed = new Date(normalized);
  if (isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const SERVICE_VISUALS = [
  { icon: 'shirt-outline', color: '#E7F1FF' },
  { icon: 'flash-outline', color: '#FFF2DF' },
  { icon: 'sunny-outline', color: '#F0EAFE' },
  { icon: 'sparkles-outline', color: '#E8F6EF' },
];

export function getServiceVisual(service: Layanan, index = 0) {
  const name = service.nama_layanan.toLowerCase();
  if (name.includes('express') || name.includes('kilat')) {
    return { icon: 'flash-outline', color: '#FFF2DF' };
  }
  if (name.includes('setrika')) {
    return { icon: 'sunny-outline', color: '#F0EAFE' };
  }
  if (name.includes('premium') || name.includes('lipat')) {
    return { icon: 'sparkles-outline', color: '#E8F6EF' };
  }
  return SERVICE_VISUALS[index % SERVICE_VISUALS.length];
}
