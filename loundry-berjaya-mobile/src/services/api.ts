import { API_BASE_URL } from '../config/api';
import {
  ApiResponse,
  CreatePelangganPayload,
  CreatePesananPayload,
  Layanan,
  Pelanggan,
  Pesanan,
  UpdatePelangganPayload,
} from '../types/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });

    const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !json || !json.success) {
      const message = json?.error || json?.message || `Permintaan gagal (${response.status})`;
      throw new Error(message);
    }

    return json.data;
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new Error('Koneksi ke server melebihi batas waktu. Pastikan server aktif.');
    }
    if (error?.message === 'Network request failed') {
      throw new Error(`Tidak dapat terhubung ke server (${API_BASE_URL}).`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const pelangganApi = {
  getAll: () => request<Pelanggan[]>('/api/pelanggan'),
  getByKode: (kode: string) => request<Pelanggan>(`/api/pelanggan/${encodeURIComponent(kode)}`),
  create: (payload: CreatePelangganPayload) =>
    request<Pelanggan>('/api/pelanggan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (kode: string, payload: UpdatePelangganPayload) =>
    request<Pelanggan>(`/api/pelanggan/${encodeURIComponent(kode)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const layananApi = {
  getAll: () => request<Layanan[]>('/api/layanan'),
  getByKode: (kode: string) => request<Layanan>(`/api/layanan/${encodeURIComponent(kode)}`),
};

export const pesananApi = {
  getAll: () => request<Pesanan[]>('/api/pesanan'),
  getByKode: (kode: string) => request<Pesanan>(`/api/pesanan/${encodeURIComponent(kode)}`),
  create: (payload: CreatePesananPayload) =>
    request<Pesanan>('/api/pesanan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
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
