import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatDateForServer, pelangganApi } from '../services/api';
import { Pelanggan, UpdatePelangganPayload } from '../types/api';

interface RegisterInput {
  nama_pelanggan: string;
  nomor_telepon_pelanggan: string;
  email_pelanggan: string;
  alamat_pelanggan?: string;
}

interface AuthContextType {
  customer: Pelanggan | null;
  isLoadingAuth: boolean;
  signIn: (email: string) => Promise<Pelanggan>;
  register: (input: RegisterInput) => Promise<Pelanggan>;
  updateProfile: (payload: UpdatePelangganPayload) => Promise<Pelanggan>;
  signOut: () => Promise<void>;
}

const STORAGE_CUSTOMER_KEY = 'userCustomer';
const STORAGE_TOKEN_KEY = 'userToken';

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [customer, setCustomer] = useState<Pelanggan | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  // Mengecek penyimpanan lokal saat aplikasi pertama kali dibuka
  useEffect(() => {
    const loadStoredAuth = async () => {
      try {
        const storedCustomer = await AsyncStorage.getItem(STORAGE_CUSTOMER_KEY);
        if (storedCustomer) {
          setCustomer(JSON.parse(storedCustomer) as Pelanggan);
        }
      } catch (error) {
        console.error('Gagal membaca sesi dari AsyncStorage:', error);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    loadStoredAuth();
  }, []);

  // Fungsi dipanggil saat Login berhasil
  const signIn = async (email: string): Promise<Pelanggan> => {
    const trimmed = email.trim();
    if (!trimmed) {
      throw new Error('Email wajib diisi.');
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
      throw new Error('Akun dengan email tersebut tidak ditemukan. Silakan daftar terlebih dahulu.');
    }

    await AsyncStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(found));
    await AsyncStorage.setItem(STORAGE_TOKEN_KEY, found.kode_pelanggan);
    setCustomer(found);
    return found;
  };

  // Fungsi dipanggil saat Registrasi berhasil
  const register = async (input: RegisterInput): Promise<Pelanggan> => {
    const created = await pelangganApi.create({
      nama_pelanggan: input.nama_pelanggan.trim(),
      nomor_telepon_pelanggan: input.nomor_telepon_pelanggan.trim(),
      email_pelanggan: input.email_pelanggan.trim(),
      alamat_pelanggan: input.alamat_pelanggan?.trim() || null,
      tanggal_registrasi_pelanggan: formatDateForServer(new Date()),
    });

    await AsyncStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(created));
    await AsyncStorage.setItem(STORAGE_TOKEN_KEY, created.kode_pelanggan);
    setCustomer(created);
    return created;
  };

  const updateProfile = async (payload: UpdatePelangganPayload): Promise<Pelanggan> => {
    if (!customer) {
      throw new Error('Sesi pelanggan tidak ditemukan.');
    }
    const updated = await pelangganApi.update(customer.kode_pelanggan, payload);
    await AsyncStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(updated));
    setCustomer(updated);
    return updated;
  };

  // Fungsi dipanggil saat tombol Logout ditekan
  const signOut = async () => {
    await AsyncStorage.removeItem(STORAGE_CUSTOMER_KEY);
    await AsyncStorage.removeItem(STORAGE_TOKEN_KEY);
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        isLoadingAuth,
        signIn,
        register,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
