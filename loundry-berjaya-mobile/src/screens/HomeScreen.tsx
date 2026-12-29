import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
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
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchData = useCallback(async (refresh = false) => {
    if (!refresh) setIsLoading(true);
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
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [customer]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchData(true);
  }, [fetchData]);

  const getOrderServiceName = (order: Pesanan): string => {
    const firstDetail = order.detail?.[0];
    if (!firstDetail) return 'Layanan Laundry';
    const matched = services.find((l) => l.kode_layanan === firstDetail.kode_layanan);
    if (!matched) return firstDetail.kode_layanan;
    const extraCount = (order.detail?.length || 1) - 1;
    return extraCount > 0 ? `${matched.nama_layanan} (+${extraCount} lainnya)` : matched.nama_layanan;
  };

  if (isLoading && services.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={C.blue} />
        <Text style={styles.loadingText}>Memuat layanan dan pesanan...</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      data={services}
      keyExtractor={(item) => item.kode_layanan}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={C.blue} />
      }
      ListHeaderComponent={
        <>
          <View style={styles.top}>
            <View>
              <Text style={styles.hello}>
                Halo, {customer ? customer.nama_pelanggan : 'selamat datang'} 👋
              </Text>
              <Text style={styles.name}>Loundry Berjaya</Text>
            </View>
            <TouchableOpacity
              style={styles.avatar}
              onPress={() => navigation.navigate('MainApp', { screen: 'Profil' } as never)}
            >
              <Ionicons name="person" size={21} color={C.blue} />
            </TouchableOpacity>
          </View>

          <View style={styles.hero}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTag}>LOUNDRY MADE EASY</Text>
              <Text style={styles.heroTitle}>Pakaian bersih,{'\n'}tanpa repot.</Text>
              <Text style={styles.heroDesc}>Serahkan urusan cucianmu kepada kami.</Text>
              <TouchableOpacity
                style={styles.heroButton}
                onPress={() => navigation.navigate('CreateOrder', {})}
              >
                <Text style={styles.heroButtonText}>Pesan sekarang</Text>
                <Ionicons name="arrow-forward" size={15} color={C.navy} />
              </TouchableOpacity>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="shirt" size={57} color="#FFFFFF" />
              <View style={styles.sparkle}>
                <Ionicons name="sparkles" size={19} color="#FFE6A6" />
              </View>
            </View>
          </View>

          <View style={styles.features}>
            <View style={styles.feature}>
              <IconBox name="time-outline" />
              <Text style={styles.featureTitle}>Tepat waktu</Text>
              <Text style={styles.featureSub}>Estimasi jelas</Text>
            </View>
            <View style={styles.feature}>
              <IconBox name="shield-checkmark-outline" color={C.green} background="#E8F6EF" />
              <Text style={styles.featureTitle}>Terpercaya</Text>
              <Text style={styles.featureSub}>Pakaian terawat</Text>
            </View>
            <View style={styles.feature}>
              <IconBox name="wallet-outline" color="#C77B19" background="#FFF3E2" />
              <Text style={styles.featureTitle}>Harga jelas</Text>
              <Text style={styles.featureSub}>Tanpa kejutan</Text>
            </View>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
              <TouchableOpacity onPress={() => fetchData()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Coba lagi</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <SectionTitle
            title="Layanan kami"
            action="Lihat semua"
            onAction={() => navigation.navigate('CreateOrder', {})}
          />
        </>
      }
      ListEmptyComponent={
        <View style={styles.orderCard}>
          <Text style={styles.orderMeta}>Belum ada layanan tersedia di server.</Text>
        </View>
      }
      renderItem={({ item, index }) => {
        const visual = getServiceVisual(item, index);
        return (
          <TouchableOpacity
            style={styles.service}
            onPress={() => navigation.navigate('ServiceDetail', { serviceId: item.kode_layanan })}
          >
            <View style={[styles.serviceIcon, { backgroundColor: visual.color }]}>
              <Ionicons name={visual.icon as any} size={25} color={C.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.serviceName}>{item.nama_layanan}</Text>
              <Text style={styles.serviceMeta}>
                {item.estimasi_pengerjaan_hari} hari · {item.berat_kg} kg/paket
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.price}>Rp{Number(item.harga_layanan).toLocaleString('id-ID')}</Text>
              <Ionicons name="chevron-forward" size={17} color={C.muted} />
            </View>
          </TouchableOpacity>
        );
      }}
      ListFooterComponent={
        <>
          <SectionTitle
            title="Pesanan terakhir"
            action="Lihat semua"
            onAction={() => navigation.navigate('MainApp', { screen: 'Pesanan' } as never)}
          />

          {latestOrder ? (
            <TouchableOpacity
              style={styles.orderCard}
              onPress={() => navigation.navigate('OrderDetail', { orderId: latestOrder.kode_pesanan })}
            >
              <View style={styles.orderTop}>
                <Text style={styles.orderCode}>{latestOrder.kode_pesanan}</Text>
                <StatusPill status={latestOrder.status_pesanan} />
              </View>
              <Text style={styles.orderService}>{getOrderServiceName(latestOrder)}</Text>
              <Text style={styles.orderMeta}>
                {latestOrder.total_berat_kg} kg · Estimasi selesai{' '}
                {formatDisplayDate(latestOrder.estimasi_selesai)}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.orderCard}>
              <Text style={styles.orderMeta}>Belum ada pesanan. Yuk buat pesanan pertamamu!</Text>
            </View>
          )}

          <Text style={styles.footer}>Loundry Berjaya · Bersih dan nyaman setiap hari.</Text>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 35 },
  centerContainer: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 12, fontSize: 12, color: C.muted },
  separator: { height: 9 },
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
  errorBox: {
    backgroundColor: '#FDECEC',
    borderRadius: 13,
    padding: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorText: { flex: 1, fontSize: 11, color: C.red, fontWeight: '600' },
  retryBtn: { backgroundColor: C.white, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  retryText: { fontSize: 11, fontWeight: '700', color: C.red },
});
