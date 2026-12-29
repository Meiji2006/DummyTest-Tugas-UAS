import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, Image, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { C, PrimaryButton } from '../components/UI';
import { API_BASE_URL } from '../config/api';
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
    <View style={s.brand}>
      <Image
        source={require('../../assets/images/logo-laundry.png')}
        style={s.logoImage}
        resizeMode="contain"
        accessibilityLabel="Logo Laundry Berjaya"
      />
      <Text style={s.tagline}>Pakaian bersih, hari lebih nyaman.</Text>
    </View>
  );
}

export function LoginScreen({ navigation }: LoginProps) {
  const { loginWithIdentifier } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await loginWithIdentifier(identifier);
      navigation.replace('MainApp');
    } catch (error: any) {
      const msg = error?.message || 'Terjadi kesalahan saat menghubungi server.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Brand />
      <View style={s.form}>
        <Text style={s.heading}>Selamat datang!</Text>
        <Text style={s.sub}>Masuk menggunakan email, nomor telepon, atau kode pelanggan.</Text>

        {errorMsg ? (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <Text style={s.label}>Email atau nomor telepon</Text>
        <TextInput
          value={identifier}
          onChangeText={(v) => {
            setIdentifier(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Contoh: Dixen@gmail.com atau 085156511059"
          placeholderTextColor="#A5AFBA"
          autoCapitalize="none"
          style={s.input}
        />

        <Text style={s.label}>Kata sandi (opsional)</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Server memverifikasi email / nomor telepon"
          placeholderTextColor="#A5AFBA"
          secureTextEntry
          style={s.input}
        />

        <PrimaryButton title="Masuk" loading={loading} onPress={handleLogin} style={{ marginTop: 15 }} />

        <View style={s.bottom}>
          <Text style={s.sub}>Belum punya akun? </Text>
          <Text onPress={() => navigation.navigate('Register')} style={s.link}>
            Daftar sekarang
          </Text>
        </View>
        <Text style={s.demo}>Terhubung ke server: {API_BASE_URL}</Text>
      </View>
    </ScrollView>
  );
}

export function RegisterScreen({ navigation }: RegisterProps) {
  const { registerCustomer } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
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

    setLoading(true);
    try {
      const created = await registerCustomer({
        nama_pelanggan: name,
        nomor_telepon_pelanggan: phone,
        email_pelanggan: email,
        alamat_pelanggan: address,
      });
      notify(
        'Pendaftaran Berhasil',
        `Selamat datang, ${created.nama_pelanggan}! Kode pelanggan Anda: ${created.kode_pelanggan}`
      );
      navigation.replace('MainApp');
    } catch (error: any) {
      const msg = error?.message || 'Terjadi kesalahan saat menghubungi server.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Brand />
      <View style={s.form}>
        <Text style={s.heading}>Buat akun</Text>
        <Text style={s.sub}>Daftar untuk menikmati layanan Loundry Berjaya.</Text>

        {errorMsg ? (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <Text style={s.label}>Nama lengkap</Text>
        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Nama sesuai identitas"
          placeholderTextColor="#A5AFBA"
          style={s.input}
        />

        <Text style={s.label}>Nomor telepon</Text>
        <TextInput
          value={phone}
          onChangeText={(v) => {
            setPhone(v);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="08xxxxxxxxxx"
          placeholderTextColor="#A5AFBA"
          keyboardType="phone-pad"
          style={s.input}
        />

        <Text style={s.label}>Email (opsional)</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          placeholderTextColor="#A5AFBA"
          autoCapitalize="none"
          keyboardType="email-address"
          style={s.input}
        />

        <Text style={s.label}>Alamat (opsional)</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Alamat lengkap"
          placeholderTextColor="#A5AFBA"
          style={s.input}
        />

        <Text style={s.label}>Kata sandi (opsional)</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Buat kata sandi"
          placeholderTextColor="#A5AFBA"
          secureTextEntry
          style={s.input}
        />

        <PrimaryButton title="Daftar" loading={loading} onPress={handleRegister} style={{ marginTop: 14 }} />

        <View style={s.bottom}>
          <Text style={s.sub}>Sudah punya akun? </Text>
          <Text onPress={() => navigation.goBack()} style={s.link}>
            Masuk
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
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
