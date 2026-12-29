import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { C, IconBox, SectionTitle, StatusPill } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import {
  formatDisplayDate,
  getServiceVisual,
  layananApi,
  pesananApi,
} from '../services/api';
import { Layanan, Pesanan } from '../types/api';
import { MainTabParamList, RootStackParamList } from '../types/navigation';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Beranda'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function HomeScreen({ navigation }: Props) {
  const { customer } = useAuth();
  const [services, setServices] = useState<Layanan[]>([]);
  const [latestOrder, setLatestOrder] = useState<Pesanan | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMsg(null);

    try {
      const [allLayanan, allPesanan] = await Promise.all([
        layananApi.getAll(),
        pesananApi.getAll(),
      ]);

      const activeServices = allLayanan.filter(
        (item) => item.status_layanan?.toLowerCase() === 'aktif'
      );
      setServices(activeServices.length > 0 ? activeServices : allLayanan);

      const myOrders = customer
        ? allPesanan.filter((p) => p.kode_pelanggan === customer.kode_pelanggan)
        : allPesanan;
      setLatestOrder(myOrders[0] || null);
    } catch (error: any) {
      setErrorMsg(error?.message || 'Gagal memuat data dari server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [customer]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const getOrderServiceName = (order: Pesanan): string => {
    const firstDetail = order.detail?.[0];
    if (!firstDetail) return 'Layanan Laundry';
    const matched = services.find((l) => l.kode_layanan === firstDetail.kode_layanan);
    if (!matched) return firstDetail.kode_layanan;
    const extraCount = (order.detail?.length || 1) - 1;
    return extraCount > 0 ? `${matched.nama_layanan} (+${extraCount} lainnya)` : matched.nama_layanan;
  };

  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={s.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={C.blue} />}
    >
      <View style={s.top}>
        <View>
          <Text style={s.hello}>
            Halo, {customer ? customer.nama_pelanggan : 'selamat datang'} 👋
          </Text>
          <Text style={s.name}>Loundry Berjaya</Text>
        </View>
        <TouchableOpacity
          style={s.avatar}
          onPress={() => navigation.navigate('MainApp', { screen: 'Profil' } as never)}
        >
          <Ionicons name="person" size={21} color={C.blue} />
        </TouchableOpacity>
      </View>

      <View style={s.hero}>
        <View style={{ flex: 1 }}>
          <Text style={s.heroTag}>LOUNDRY MADE EASY</Text>
          <Text style={s.heroTitle}>Pakaian bersih,{'\n'}tanpa repot.</Text>
          <Text style={s.heroDesc}>Serahkan urusan cucianmu kepada kami.</Text>
          <TouchableOpacity
            style={s.heroButton}
            onPress={() => navigation.navigate('CreateOrder', {})}
          >
            <Text style={s.heroButtonText}>Pesan sekarang</Text>
            <Ionicons name="arrow-forward" size={15} color={C.navy} />
          </TouchableOpacity>
        </View>
        <View style={s.heroIcon}>
          <Ionicons name="shirt" size={57} color="#FFFFFF" />
          <View style={s.sparkle}>
            <Ionicons name="sparkles" size={19} color="#FFE6A6" />
          </View>
        </View>
      </View>

      <View style={s.features}>
        <View style={s.feature}>
          <IconBox name="time-outline" />
          <Text style={s.featureTitle}>Tepat waktu</Text>
          <Text style={s.featureSub}>Estimasi jelas</Text>
        </View>
        <View style={s.feature}>
          <IconBox name="shield-checkmark-outline" color={C.green} background="#E8F6EF" />
          <Text style={s.featureTitle}>Terpercaya</Text>
          <Text style={s.featureSub}>Pakaian terawat</Text>
        </View>
        <View style={s.feature}>
          <IconBox name="wallet-outline" color="#C77B19" background="#FFF3E2" />
          <Text style={s.featureTitle}>Harga jelas</Text>
          <Text style={s.featureSub}>Tanpa kejutan</Text>
        </View>
      </View>

      {errorMsg ? (
        <View style={s.errorBox}>
          <Text style={s.errorText}>{errorMsg}</Text>
          <TouchableOpacity onPress={() => loadData()} style={s.retryBtn}>
            <Text style={s.retryText}>Coba lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <SectionTitle
        title="Layanan kami"
        action="Lihat semua"
        onAction={() => navigation.navigate('CreateOrder', {})}
      />

      {loading && services.length === 0 ? (
        <ActivityIndicator color={C.blue} style={{ marginVertical: 20 }} />
      ) : services.length === 0 ? (
        <View style={s.orderCard}>
          <Text style={s.orderMeta}>Belum ada layanan tersedia di server.</Text>
        </View>
      ) : (
        services.map((item, idx) => {
          const visual = getServiceVisual(item, idx);
          return (
            <TouchableOpacity
              key={item.kode_layanan}
              style={s.service}
              onPress={() => navigation.navigate('ServiceDetail', { serviceId: item.kode_layanan })}
            >
              <View style={[s.serviceIcon, { backgroundColor: visual.color }]}>
                <Ionicons name={visual.icon as any} size={25} color={C.navy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.serviceName}>{item.nama_layanan}</Text>
                <Text style={s.serviceMeta}>
                  {item.estimasi_pengerjaan_hari} hari · {item.berat_kg} kg/paket
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.price}>Rp{Number(item.harga_layanan).toLocaleString('id-ID')}</Text>
                <Ionicons name="chevron-forward" size={17} color={C.muted} />
              </View>
            </TouchableOpacity>
          );
        })
      )}

      <SectionTitle
        title="Pesanan terakhir"
        action="Lihat semua"
        onAction={() => navigation.navigate('MainApp', { screen: 'Pesanan' } as never)}
      />

      {latestOrder ? (
        <TouchableOpacity
          style={s.orderCard}
          onPress={() => navigation.navigate('OrderDetail', { orderId: latestOrder.kode_pesanan })}
        >
          <View style={s.orderTop}>
            <Text style={s.orderCode}>{latestOrder.kode_pesanan}</Text>
            <StatusPill status={latestOrder.status_pesanan} />
          </View>
          <Text style={s.orderService}>{getOrderServiceName(latestOrder)}</Text>
          <Text style={s.orderMeta}>
            {latestOrder.total_berat_kg} kg · Estimasi selesai{' '}
            {formatDisplayDate(latestOrder.estimasi_selesai)}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={s.orderCard}>
          <Text style={s.orderMeta}>Belum ada pesanan. Yuk buat pesanan pertamamu!</Text>
        </View>
      )}

      <Text style={s.footer}>Loundry Berjaya · Bersih dan nyaman setiap hari.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 35 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  hello: { fontSize: 12, color: C.muted },
  name: { fontSize: 20, fontWeight: '900', color: C.navy, marginTop: 3 },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  hero: { backgroundColor: C.navy, borderRadius: 22, padding: 20, flexDirection: 'row', overflow: 'hidden', minHeight: 180 },
  heroTag: { fontSize: 9, fontWeight: '900', letterSpacing: 1.4, color: '#B9D9F8' },
  heroTitle: { fontSize: 23, fontWeight: '900', color: C.white, lineHeight: 29, marginTop: 8 },
  heroDesc: { fontSize: 11, color: '#D6E5F4', marginTop: 7 },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#D7EBFF',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 15,
  },
  heroButtonText: { fontSize: 11, fontWeight: '800', color: C.navy },
  heroIcon: { width: 90, alignItems: 'center', justifyContent: 'center' },
  sparkle: { position: 'absolute', right: 2, top: 23 },
  features: { flexDirection: 'row', gap: 9, marginVertical: 18 },
  feature: { flex: 1, backgroundColor: C.white, borderRadius: 15, padding: 11, alignItems: 'center' },
  featureTitle: { fontSize: 10, fontWeight: '800', color: C.text, marginTop: 8 },
  featureSub: { fontSize: 9, color: C.muted, marginTop: 3 },
  service: {
    backgroundColor: C.white,
    borderRadius: 15,
    padding: 12,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  serviceIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  serviceName: { fontSize: 13, fontWeight: '800', color: C.text },
  serviceMeta: { fontSize: 10, color: C.muted, marginTop: 5 },
  price: { fontSize: 12, fontWeight: '900', color: C.blue, marginBottom: 4 },
  orderCard: { backgroundColor: C.white, padding: 15, borderRadius: 15 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { fontSize: 11, fontWeight: '800', color: C.navy },
  orderService: { fontSize: 14, fontWeight: '800', color: C.text, marginTop: 12 },
  orderMeta: { fontSize: 10, color: C.muted, marginTop: 5 },
  footer: { fontSize: 10, color: '#9AA6B2', textAlign: 'center', marginTop: 24 },
  errorBox: { backgroundColor: '#FDECEC', borderRadius: 13, padding: 12, marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  errorText: { flex: 1, fontSize: 11, color: C.red, fontWeight: '600' },
  retryBtn: { backgroundColor: C.white, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  retryText: { fontSize: 11, fontWeight: '700', color: C.red },
});
