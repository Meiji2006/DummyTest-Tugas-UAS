import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { C, PrimaryButton } from '../components/UI';
import { RootStackParamList } from '../types/navigation';

type LoginProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
type RegisterProps = NativeStackScreenProps<RootStackParamList, 'Register'>;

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
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><Brand /><View style={s.form}><Text style={s.heading}>Selamat datang!</Text><Text style={s.sub}>Masuk untuk melanjutkan pemesanan Loundry.</Text>
    <Text style={s.label}>Email atau nomor telepon</Text><TextInput value={email} onChangeText={setEmail} placeholder="Masukkan email atau nomor telepon" placeholderTextColor="#A5AFBA" style={s.input} />
    <Text style={s.label}>Kata sandi</Text><TextInput value={password} onChangeText={setPassword} placeholder="Masukkan kata sandi" placeholderTextColor="#A5AFBA" secureTextEntry style={s.input} />
    <PrimaryButton title="Masuk" onPress={() => navigation.replace('MainApp')} style={{ marginTop: 15 }} />
    <View style={s.bottom}><Text style={s.sub}>Belum punya akun? </Text><Text onPress={() => navigation.navigate('Register')} style={s.link}>Daftar sekarang</Text></View>
    <Text style={s.demo}>Mode tampilan: tombol masuk menggunakan akun demo lokal.</Text>
  </View></ScrollView>;
}

export function RegisterScreen({ navigation }: RegisterProps) {
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><Brand /><View style={s.form}><Text style={s.heading}>Buat akun</Text><Text style={s.sub}>Daftar untuk menikmati layanan Loundry Berjaya.</Text>
    {[['Nama lengkap', name, setName, 'Nama sesuai identitas'], ['Nomor telepon', phone, setPhone, '08xxxxxxxxxx'], ['Email', email, setEmail, 'nama@email.com'], ['Kata sandi', password, setPassword, 'Buat kata sandi']].map((item, i) => <View key={i}><Text style={s.label}>{item[0]}</Text><TextInput value={item[1] as string} onChangeText={item[2] as (v:string)=>void} placeholder={item[3] as string} placeholderTextColor="#A5AFBA" secureTextEntry={i===3} style={s.input} /></View>)}
    <PrimaryButton title="Daftar" onPress={() => { Alert.alert('Pendaftaran demo', 'Tampilan registrasi berhasil diuji. Integrasi API dapat ditambahkan berikutnya.'); navigation.goBack(); }} style={{ marginTop: 14 }} />
    <View style={s.bottom}><Text style={s.sub}>Sudah punya akun? </Text><Text onPress={() => navigation.goBack()} style={s.link}>Masuk</Text></View>
  </View></ScrollView>;
}

const s = StyleSheet.create({ page:{ flexGrow:1, backgroundColor:C.bg, padding:24, justifyContent:'center' }, brand:{ alignItems:'center', marginBottom:34 }, logo:{ width:62,height:62,borderRadius:21,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',marginBottom:12 }, brandName:{fontSize:25,fontWeight:'900',color:C.navy},tagline:{fontSize:12,color:C.muted,marginTop:5},form:{backgroundColor:C.white,borderRadius:22,padding:22},heading:{fontSize:23,fontWeight:'800',color:C.text},sub:{fontSize:13,color:C.muted,lineHeight:20,marginTop:5},label:{fontSize:12,fontWeight:'700',color:C.text,marginTop:19,marginBottom:8},input:{height:49,borderWidth:1,borderColor:C.line,borderRadius:12,paddingHorizontal:14,color:C.text,fontSize:13,backgroundColor:'#FBFCFE'},bottom:{flexDirection:'row',justifyContent:'center',marginTop:22},link:{fontSize:13,fontWeight:'800',color:C.blue},demo:{fontSize:10,color:'#9AA6B2',textAlign:'center',marginTop:20} });
