import React, { createContext, useContext, useState } from 'react';
import { formatDateForServer, pelangganApi } from '../services/api';
import { Pelanggan, UpdatePelangganPayload } from '../types/api';

type RegisterInput = {
  nama_pelanggan: string;
  nomor_telepon_pelanggan: string;
  email_pelanggan?: string;
  alamat_pelanggan?: string;
};

type AuthContextValue = {
  customer: Pelanggan | null;
  setCustomer: (customer: Pelanggan | null) => void;
  loginWithIdentifier: (identifier: string) => Promise<Pelanggan>;
  registerCustomer: (input: RegisterInput) => Promise<Pelanggan>;
  updateProfile: (payload: UpdatePelangganPayload) => Promise<Pelanggan>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<Pelanggan | null>(null);

  const loginWithIdentifier = async (identifier: string): Promise<Pelanggan> => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      throw new Error('Masukkan email, nomor telepon, atau kode pelanggan terlebih dahulu.');
    }

    const allPelanggan = await pelangganApi.getAll();
    const lower = trimmed.toLowerCase();
    const found = allPelanggan.find(
      (p) =>
        (p.email_pelanggan && p.email_pelanggan.trim().toLowerCase() === lower) ||
        p.nomor_telepon_pelanggan.trim() === trimmed ||
        p.kode_pelanggan.trim().toLowerCase() === lower
    );

    if (!found) {
      throw new Error('Akun pelanggan tidak ditemukan. Periksa kembali email/nomor telepon atau daftar akun baru.');
    }

    setCustomer(found);
    return found;
  };

  const registerCustomer = async (input: RegisterInput): Promise<Pelanggan> => {
    const created = await pelangganApi.create({
      nama_pelanggan: input.nama_pelanggan.trim(),
      nomor_telepon_pelanggan: input.nomor_telepon_pelanggan.trim(),
      email_pelanggan: input.email_pelanggan?.trim() || null,
      alamat_pelanggan: input.alamat_pelanggan?.trim() || null,
      tanggal_registrasi_pelanggan: formatDateForServer(new Date()),
    });

    setCustomer(created);
    return created;
  };

  const updateProfile = async (payload: UpdatePelangganPayload): Promise<Pelanggan> => {
    if (!customer) {
      throw new Error('Sesi pelanggan tidak ditemukan.');
    }
    const updated = await pelangganApi.update(customer.kode_pelanggan, payload);
    setCustomer(updated);
    return updated;
  };

  const logout = () => {
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        setCustomer,
        loginWithIdentifier,
        registerCustomer,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
