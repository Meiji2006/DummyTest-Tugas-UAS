import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, Image, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { C, PrimaryButton } from '../components/UI';
import { BASE_URL } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types/navigation';

type LoginProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
type RegisterProps = NativeStackScreenProps<RootStackParamList, 'Register'>;

function notify(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function Brand() {
  return (
    <View style={styles.brand}>
      <Image
        source={require('../../assets/images/logo-laundry.png')}
        style={styles.logoImage}
        resizeMode="contain"
        accessibilityLabel="Logo Laundry Berjaya"
      />
      <Text style={styles.tagline}>Pakaian bersih, hari lebih nyaman.</Text>
    </View>
  );
}

export function LoginScreen({ navigation }: LoginProps) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim()) {
      setErrorMsg('Email wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn(email);
    } catch (error: any) {
      const msg = error?.message || 'Terjadi kesalahan saat menghubungi server.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Brand />
      <View style={styles.form}>
        <Text style={styles.heading}>Selamat datang!</Text>
        <Text style={styles.sub}>Masuk menggunakan email yang sudah terdaftar.</Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Contoh: Dixen@gmail.com"
          placeholderTextColor="#A5AFBA"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <PrimaryButton title="Masuk" loading={isSubmitting} onPress={handleLogin} style={{ marginTop: 15 }} />

        <View style={styles.bottom}>
          <Text style={styles.sub}>Belum punya akun? </Text>
          <Text onPress={() => navigation.navigate('Register')} style={styles.link}>
            Daftar sekarang
          </Text>
        </View>
        <Text style={styles.demo}>Terhubung ke server: {BASE_URL}</Text>
      </View>
    </ScrollView>
  );
}

export function RegisterScreen({ navigation }: RegisterProps) {
  const { register } = useAuth();
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Nama lengkap wajib diisi.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Nomor telepon wajib diisi.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Email wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await register({
        nama_pelanggan: name,
        nomor_telepon_pelanggan: phone,
        email_pelanggan: email,
        alamat_pelanggan: address,
      });
      notify(
        'Pendaftaran Berhasil',
        `Selamat datang, ${created.nama_pelanggan}! Kode pelanggan Anda: ${created.kode_pelanggan}`
      );
    } catch (error: any) {
      const msg = error?.message || 'Terjadi kesalahan saat menghubungi server.';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Brand />
      <View style={styles.form}>
        <Text style={styles.heading}>Buat akun</Text>
        <Text style={styles.sub}>Daftar untuk menikmati layanan Loundry Berjaya.</Text>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Nama lengkap</Text>
        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Nama sesuai identitas"
          placeholderTextColor="#A5AFBA"
          style={styles.input}
        />

        <Text style={styles.label}>Nomor telepon</Text>
        <TextInput
          value={phone}
          onChangeText={(v) => {
            setPhone(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="08xxxxxxxxxx"
          placeholderTextColor="#A5AFBA"
          keyboardType="phone-pad"
          style={styles.input}
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="nama@email.com"
          placeholderTextColor="#A5AFBA"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <Text style={styles.label}>Alamat (opsional)</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Alamat lengkap"
          placeholderTextColor="#A5AFBA"
          style={styles.input}
        />

        <PrimaryButton title="Daftar" loading={isSubmitting} onPress={handleRegister} style={{ marginTop: 14 }} />

        <View style={styles.bottom}>
          <Text style={styles.sub}>Sudah punya akun? </Text>
          <Text onPress={() => navigation.goBack()} style={styles.link}>
            Masuk
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center' },
  brand: { alignItems: 'center', marginBottom: 34 },
  logoImage: { width: 110, height: 110, marginBottom: 8 },
  tagline: { fontSize: 12, color: C.muted, marginTop: 5 },
  form: { backgroundColor: C.white, borderRadius: 22, padding: 22 },
  heading: { fontSize: 23, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.muted, lineHeight: 20, marginTop: 5 },
  label: { fontSize: 12, fontWeight: '700', color: C.text, marginTop: 19, marginBottom: 8 },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 13,
    backgroundColor: '#FBFCFE',
  },
  bottom: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  link: { fontSize: 13, fontWeight: '800', color: C.blue },
  demo: { fontSize: 10, color: '#9AA6B2', textAlign: 'center', marginTop: 20 },
  errorBox: {
    backgroundColor: '#FDECEC',
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#F8CACA',
  },
  errorText: { fontSize: 12, color: C.red, fontWeight: '600', lineHeight: 18 },
});
