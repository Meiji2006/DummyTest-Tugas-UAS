import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { C, IconBox, PrimaryButton, StatusPill } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import {
  formatDateTimeForServer,
  formatDisplayDate,
  getServiceVisual,
  layananApi,
  pesananApi,
} from '../services/api';
import { Layanan, Pesanan } from '../types/api';
import { RootStackParamList } from '../types/navigation';

type DetailProps = NativeStackScreenProps<RootStackParamList, 'ServiceDetail'>;
type CreateProps = NativeStackScreenProps<RootStackParamList, 'CreateOrder'>;
type OrderProps = NativeStackScreenProps<RootStackParamList, 'OrderDetail'>;

export function ServiceDetailScreen({ route, navigation }: DetailProps) {
  const [item, setItem] = useState<Layanan | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchService = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await layananApi.getByKode(route.params.serviceId);
      setItem(data);
    } catch (error: any) {
      setErrorMsg(error?.message || 'Gagal memuat detail layanan.');
    } finally {
      setLoading(false);
    }
  }, [route.params.serviceId]);

  useEffect(() => {
    fetchService();
  }, [fetchService]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  if (errorMsg || !item) {
    return (
      <View style={s.center}>
        <Text style={s.empty}>{errorMsg || 'Layanan tidak ditemukan.'}</Text>
        <PrimaryButton title="Coba lagi" onPress={fetchService} style={{ marginTop: 14 }} />
      </View>
    );
  }

  const visual = getServiceVisual(item);

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <View style={[s.detailArt, { backgroundColor: visual.color }]}>
        <Ionicons name={visual.icon as any} size={75} color={C.navy} />
      </View>
      <Text style={s.title}>{item.nama_layanan}</Text>
      <Text style={s.description}>
        Kode layanan {item.kode_layanan} · Status {item.status_layanan}
      </Text>

      <View style={s.infoRow}>
        <IconBox name="cash-outline" />
        <View style={{ flex: 1 }}>
          <Text style={s.infoLabel}>Harga layanan</Text>
          <Text style={s.infoValue}>
            Rp{Number(item.harga_layanan).toLocaleString('id-ID')} / {item.berat_kg} kg
          </Text>
        </View>
      </View>

      <View style={s.infoRow}>
        <IconBox name="time-outline" background="#FFF3E2" color="#C77B19" />
        <View style={{ flex: 1 }}>
          <Text style={s.infoLabel}>Estimasi pengerjaan</Text>
          <Text style={s.infoValue}>{item.estimasi_pengerjaan_hari} hari</Text>
        </View>
      </View>

      <View style={s.note}>
        <Ionicons name="information-circle-outline" size={18} color={C.blue} />
        <Text style={s.noteText}>
          Harga akhir mengikuti jumlah paket dan berat pakaian setelah ditimbang oleh petugas.
        </Text>
      </View>

      <PrimaryButton
        title="Pesan layanan ini"
        onPress={() => navigation.navigate('CreateOrder', { serviceId: item.kode_layanan })}
      />
    </ScrollView>
  );
}

export function CreateOrderScreen({ route, navigation }: CreateProps) {
  const { customer } = useAuth();
  const [services, setServices] = useState<Layanan[]>([]);
  const [selected, setSelected] = useState<string>(route.params.serviceId || '');
  const [qtyText, setQtyText] = useState('1');
  const [note, setNote] = useState('');
  const [loadingServices, setLoadingServices] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoadingServices(true);
    try {
      const data = await layananApi.getAll();
      const active = data.filter((l) => l.status_layanan?.toLowerCase() === 'aktif');
      const list = active.length > 0 ? active : data;
      setServices(list);
      if (list.length > 0) {
        const preferred = route.params.serviceId && list.some((l) => l.kode_layanan === route.params.serviceId)
          ? route.params.serviceId
          : list[0].kode_layanan;
        setSelected((prev) => prev || preferred);
      }
    } catch (error: any) {
      Alert.alert('Gagal Memuat Layanan', error?.message || 'Tidak dapat mengambil daftar layanan.');
    } finally {
      setLoadingServices(false);
    }
  }, [route.params.serviceId]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const service = services.find((x) => x.kode_layanan === selected) || services[0];
  const qty = Math.max(1, parseInt(qtyText, 10) || 1);
  const totalBerat = service ? Number((Number(service.berat_kg) * qty).toFixed(2)) : 0;
  const totalHarga = service ? Number(service.harga_layanan) * qty : 0;

  const handleSubmit = async () => {
    if (!customer) {
      Alert.alert('Belum Masuk', 'Silakan masuk terlebih dahulu untuk membuat pesanan.');
      return;
    }
    if (!service) {
      Alert.alert('Layanan Kosong', 'Pilih layanan terlebih dahulu.');
      return;
    }

    const now = new Date();
    const estimasiDate = new Date(now);
    estimasiDate.setDate(estimasiDate.getDate() + (Number(service.estimasi_pengerjaan_hari) || 1));

    setSubmitting(true);
    try {
      const created = await pesananApi.create({
        kode_pelanggan: customer.kode_pelanggan,
        tanggal_pesanan: formatDateTimeForServer(now),
        estimasi_selesai: formatDateTimeForServer(estimasiDate),
        catatan_pesanan: note.trim() || null,
        status_pesanan: 'Menunggu',
        total_berat_kg: totalBerat,
        total_harga: totalHarga,
        status_pembayaran: 'Belum Lunas',
        detail: [
          {
            kode_layanan: service.kode_layanan,
            qty,
            catatan_pemesanan: note.trim() || null,
            subtotal_harga: totalHarga,
          },
        ],
      });

      const msg = `Kode pesanan Anda: ${created.kode_pesanan}`;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
        window.alert(`Pesanan Berhasil Dibuat\n\n${msg}`);
      } else {
        Alert.alert('Pesanan Berhasil Dibuat', msg);
      }
      navigation.navigate('MainApp', { screen: 'Pesanan' } as never);
    } catch (error: any) {
      const errMsg = error?.message || 'Terjadi kesalahan saat menyimpan pesanan.';
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
        window.alert(`Gagal Membuat Pesanan\n\n${errMsg}`);
      } else {
        Alert.alert('Gagal Membuat Pesanan', errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingServices) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Buat pesanan</Text>
      <Text style={s.description}>Pilih layanan dan tentukan jumlah paket cucianmu.</Text>

      <Text style={s.label}>Pilih layanan</Text>
      {services.map((item, idx) => {
        const visual = getServiceVisual(item, idx);
        const isSelected = selected === item.kode_layanan;
        return (
          <TouchableOpacity
            key={item.kode_layanan}
            onPress={() => setSelected(item.kode_layanan)}
            style={[s.option, isSelected && s.optionSelected]}
          >
            <View style={[s.smallIcon, { backgroundColor: visual.color }]}>
              <Ionicons name={visual.icon as any} size={21} color={C.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.optionName}>{item.nama_layanan}</Text>
              <Text style={s.optionMeta}>
                Rp{Number(item.harga_layanan).toLocaleString('id-ID')} / {item.berat_kg} kg · {item.estimasi_pengerjaan_hari} hari
              </Text>
            </View>
            <Ionicons
              name={isSelected ? 'radio-button-on' : 'radio-button-off'}
              size={21}
              color={isSelected ? C.blue : C.muted}
            />
          </TouchableOpacity>
        );
      })}

      <Text style={s.label}>Jumlah paket (qty)</Text>
      <TextInput
        keyboardType="number-pad"
        value={qtyText}
        onChangeText={setQtyText}
        style={s.input}
        placeholder="Contoh: 1"
      />

      <Text style={s.label}>Catatan (opsional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        style={[s.input, s.textArea]}
        multiline
        placeholder="Contoh: pisahkan pakaian putih"
        textAlignVertical="top"
      />

      {service ? (
        <View style={s.summary}>
          <Text style={s.summaryTitle}>Ringkasan pesanan</Text>
          <View style={s.summaryLine}>
            <Text style={s.summaryMuted}>
              {service.nama_layanan} × {qty} ({totalBerat} kg)
            </Text>
            <Text style={s.summaryMuted}>Rp{totalHarga.toLocaleString('id-ID')}</Text>
          </View>
          <View style={s.separator} />
          <View style={s.summaryLine}>
            <Text style={s.totalLabel}>Total estimasi</Text>
            <Text style={s.totalValue}>Rp{totalHarga.toLocaleString('id-ID')}</Text>
          </View>
        </View>
      ) : null}

      <PrimaryButton
        title="Kirim pesanan"
        loading={submitting}
        disabled={!service}
        onPress={handleSubmit}
      />
      <Text style={s.hint}>* Total akhir akan disesuaikan dengan hasil penimbangan di outlet.</Text>
    </ScrollView>
  );
}

export function MyOrdersScreen({ navigation }: any) {
  const { customer } = useAuth();
  const [filter, setFilter] = useState('Semua');
  const [orders, setOrders] = useState<Pesanan[]>([]);
  const [services, setServices] = useState<Layanan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [allOrders, allServices] = await Promise.all([
        pesananApi.getAll(),
        layananApi.getAll(),
      ]);
      setServices(allServices);
      const filteredByCustomer = customer
        ? allOrders.filter((o) => o.kode_pelanggan === customer.kode_pelanggan)
        : allOrders;
      setOrders(filteredByCustomer);
    } catch (error: any) {
      Alert.alert('Gagal Memuat Pesanan', error?.message || 'Tidak dapat menghubungi server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [customer]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const list = useMemo(() => {
    if (filter === 'Semua') return orders;
    return orders.filter((x) => x.status_pesanan?.toLowerCase() === filter.toLowerCase());
  }, [filter, orders]);

  const getServiceLabel = (order: Pesanan) => {
    const first = order.detail?.[0];
    if (!first) return 'Layanan Laundry';
    const found = services.find((l) => l.kode_layanan === first.kode_layanan);
    const baseName = found ? found.nama_layanan : first.kode_layanan;
    const extra = (order.detail?.length || 1) - 1;
    return extra > 0 ? `${baseName} (+${extra} lainnya)` : baseName;
  };

  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadOrders(true)} tintColor={C.blue} />}
    >
      <Text style={s.title}>Pesanan saya</Text>
      <Text style={s.description}>Pantau proses Loundry dan lihat riwayat pesananmu.</Text>

      <View style={s.filters}>
        {['Semua', 'Menunggu', 'Diproses', 'Selesai'].map((x) => (
          <TouchableOpacity
            key={x}
            onPress={() => setFilter(x)}
            style={[s.filter, filter === x && s.filterActive]}
          >
            <Text style={[s.filterText, filter === x && s.filterTextActive]}>{x}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && orders.length === 0 ? (
        <ActivityIndicator color={C.blue} style={{ marginTop: 30 }} />
      ) : list.length === 0 ? (
        <Text style={s.empty}>Belum ada pesanan pada kategori ini.</Text>
      ) : (
        list.map((order) => (
          <TouchableOpacity
            key={order.kode_pesanan}
            style={s.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: order.kode_pesanan })}
          >
            <View style={s.orderTop}>
              <Text style={s.orderCode}>{order.kode_pesanan}</Text>
              <StatusPill status={order.status_pesanan} />
            </View>
            <Text style={s.orderService}>{getServiceLabel(order)}</Text>
            <Text style={s.orderMeta}>
              {formatDisplayDate(order.tanggal_pesanan)} · {order.total_berat_kg} kg
            </Text>
            <View style={s.orderBottom}>
              <Text style={s.orderTotal}>Rp{Number(order.total_harga).toLocaleString('id-ID')}</Text>
              <View style={s.detailLink}>
                <Text style={s.detailLinkText}>Detail</Text>
                <Ionicons name="chevron-forward" size={14} color={C.blue} />
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

export function OrderDetailScreen({ route }: OrderProps) {
  const [order, setOrder] = useState<Pesanan | null>(null);
  const [services, setServices] = useState<Layanan[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const [orderData, serviceData] = await Promise.all([
        pesananApi.getByKode(route.params.orderId),
        layananApi.getAll(),
      ]);
      setOrder(orderData);
      setServices(serviceData);
    } catch (error: any) {
      Alert.alert('Gagal Memuat Detail', error?.message || 'Tidak dapat memuat detail pesanan.');
    } finally {
      setLoading(false);
    }
  }, [route.params.orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={s.center}>
        <Text style={s.empty}>Pesanan tidak ditemukan.</Text>
        <PrimaryButton title="Coba lagi" onPress={loadOrder} style={{ marginTop: 14 }} />
      </View>
    );
  }

  const statusLower = (order.status_pesanan || '').toLowerCase();
  const steps = ['Pesanan diterima', 'Sedang diproses', 'Selesai'];
  const active = statusLower === 'selesai' || statusLower === 'diambil' ? 2 : statusLower === 'diproses' ? 1 : 0;

  const getServiceName = (kode: string) => {
    const found = services.find((l) => l.kode_layanan === kode);
    return found ? found.nama_layanan : kode;
  };

  const titleService = order.detail?.[0]
    ? getServiceName(order.detail[0].kode_layanan)
    : 'Layanan Laundry';

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <View style={s.detailOrderHead}>
        <Text style={s.orderCode}>{order.kode_pesanan}</Text>
        <View style={{ marginTop: 8 }}>
          <StatusPill status={order.status_pesanan} />
        </View>
        <Text style={s.orderService}>{titleService}</Text>
        <Text style={s.orderMeta}>Dibuat pada {formatDisplayDate(order.tanggal_pesanan)}</Text>
      </View>

      <View style={s.summary}>
        <Text style={s.summaryTitle}>Status pengerjaan</Text>
        {steps.map((step, i) => (
          <View key={step} style={s.timelineRow}>
            <View style={[s.timelineMark, i > active && { backgroundColor: C.line }]}>
              {i <= active ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.timelineTitle, i <= active && { color: C.navy }]}>{step}</Text>
              {i === active && (
                <Text style={s.timelineSub}>Status saat ini: {order.status_pesanan}</Text>
              )}
            </View>
          </View>
        ))}
      </View>

      {order.detail && order.detail.length > 0 ? (
        <View style={s.summary}>
          <Text style={s.summaryTitle}>Rincian layanan</Text>
          {order.detail.map((d, idx) => (
            <View key={`${d.kode_layanan}-${idx}`} style={s.summaryLine}>
              <Text style={s.summaryMuted}>
                {getServiceName(d.kode_layanan)} × {d.qty}
              </Text>
              <Text style={s.infoValue}>Rp{Number(d.subtotal_harga).toLocaleString('id-ID')}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={s.summary}>
        <Text style={s.summaryTitle}>Informasi pesanan</Text>
        <View style={s.summaryLine}>
          <Text style={s.summaryMuted}>Berat</Text>
          <Text style={s.infoValue}>{order.total_berat_kg} kg</Text>
        </View>
        <View style={s.summaryLine}>
          <Text style={s.summaryMuted}>Estimasi selesai</Text>
          <Text style={s.infoValue}>{formatDisplayDate(order.estimasi_selesai)}</Text>
        </View>
        <View style={s.summaryLine}>
          <Text style={s.summaryMuted}>Pembayaran</Text>
          <Text style={s.infoValue}>{order.status_pembayaran}</Text>
        </View>
        {order.catatan_pesanan ? (
          <View style={s.summaryLine}>
            <Text style={s.summaryMuted}>Catatan</Text>
            <Text style={s.infoValue}>{order.catatan_pesanan}</Text>
          </View>
        ) : null}
        <View style={s.separator} />
        <View style={s.summaryLine}>
          <Text style={s.totalLabel}>Total</Text>
          <Text style={s.totalValue}>Rp{Number(order.total_harga).toLocaleString('id-ID')}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

export function ProfileScreen({ navigation }: any) {
  const { customer, updateProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [nama, setNama] = useState(customer?.nama_pelanggan || '');
  const [telepon, setTelepon] = useState(customer?.nomor_telepon_pelanggan || '');
  const [email, setEmail] = useState(customer?.email_pelanggan || '');
  const [alamat, setAlamat] = useState(customer?.alamat_pelanggan || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setNama(customer.nama_pelanggan);
      setTelepon(customer.nomor_telepon_pelanggan);
      setEmail(customer.email_pelanggan || '');
      setAlamat(customer.alamat_pelanggan || '');
    }
  }, [customer]);

  const handleSave = async () => {
    if (!nama.trim() || !telepon.trim()) {
      Alert.alert('Validasi', 'Nama dan nomor telepon wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        nama_pelanggan: nama.trim(),
        nomor_telepon_pelanggan: telepon.trim(),
        email_pelanggan: email.trim() || null,
        alamat_pelanggan: alamat.trim() || null,
      });
      setEditing(false);
      Alert.alert('Berhasil', 'Data profil berhasil diperbarui.');
    } catch (error: any) {
      Alert.alert('Gagal Menyimpan', error?.message || 'Tidak dapat memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.title}>Profil saya</Text>
      <View style={s.profileCard}>
        <View style={s.profileAvatar}>
          <Ionicons name="person" size={32} color={C.blue} />
        </View>
        <Text style={s.profileName}>{customer?.nama_pelanggan || 'Pelanggan Loundry'}</Text>
        <Text style={s.profileEmail}>{customer?.email_pelanggan || customer?.nomor_telepon_pelanggan || '-'}</Text>
        <Text style={s.member}>{customer?.kode_pelanggan || 'Pelanggan'}</Text>
      </View>

      {editing ? (
        <View style={s.summary}>
          <Text style={s.summaryTitle}>Ubah informasi pribadi</Text>
          <Text style={s.label}>Nama lengkap</Text>
          <TextInput value={nama} onChangeText={setNama} style={s.input} />
          <Text style={s.label}>Nomor telepon</Text>
          <TextInput value={telepon} onChangeText={setTelepon} keyboardType="phone-pad" style={s.input} />
          <Text style={s.label}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" style={s.input} />
          <Text style={s.label}>Alamat</Text>
          <TextInput value={alamat} onChangeText={setAlamat} style={s.input} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <TouchableOpacity style={s.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={s.cancelBtnText}>Batal</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Simpan" loading={saving} onPress={handleSave} />
            </View>
          </View>
        </View>
      ) : (
        <View style={s.menuCard}>
          <TouchableOpacity style={s.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="person-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={s.menuText}>Informasi pribadi</Text>
              <Text style={s.menuSub}>{customer?.nama_pelanggan || '-'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity style={s.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="call-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={s.menuText}>Nomor telepon</Text>
              <Text style={s.menuSub}>{customer?.nomor_telepon_pelanggan || '-'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity style={s.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="location-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={s.menuText}>Alamat</Text>
              <Text style={s.menuSub}>{customer?.alamat_pelanggan || 'Belum diisi'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.menuItem, { borderBottomWidth: 0 }]}
            onPress={() =>
              Alert.alert('Bantuan', 'Hubungi kasir Loundry Berjaya jika memerlukan bantuan terkait pesanan Anda.')
            }
          >
            <Ionicons name="help-circle-outline" size={20} color={C.blue} />
            <Text style={s.menuText}>Bantuan</Text>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity style={s.logout} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={19} color={C.red} />
        <Text style={s.logoutText}>Keluar</Text>
      </TouchableOpacity>
      <Text style={s.version}>Loundry Berjaya Mobile · Versi 1.0.0</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 35 },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 23, fontWeight: '900', color: C.navy },
  description: { fontSize: 12, color: C.muted, lineHeight: 19, marginTop: 6, marginBottom: 18 },
  detailArt: { height: 180, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: C.white, padding: 13, borderRadius: 15, marginBottom: 10 },
  infoLabel: { fontSize: 10, color: C.muted },
  infoValue: { fontSize: 13, fontWeight: '800', color: C.text, marginTop: 4 },
  note: { flexDirection: 'row', gap: 9, backgroundColor: C.blueLight, padding: 13, borderRadius: 13, marginVertical: 15 },
  noteText: { flex: 1, fontSize: 11, color: C.navy, lineHeight: 17 },
  label: { fontSize: 12, fontWeight: '800', color: C.text, marginTop: 17, marginBottom: 9 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.white, borderRadius: 14, padding: 12, marginBottom: 9, borderWidth: 1, borderColor: 'transparent' },
  optionSelected: { borderColor: C.blue, backgroundColor: '#F7FBFF' },
  smallIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  optionName: { fontSize: 12, fontWeight: '800', color: C.text },
  optionMeta: { fontSize: 10, color: C.muted, marginTop: 4 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 13, color: C.text, fontSize: 13 },
  textArea: { height: 85, paddingTop: 12 },
  summary: { backgroundColor: C.white, borderRadius: 16, padding: 16, marginVertical: 16 },
  summaryTitle: { fontSize: 14, fontWeight: '900', color: C.navy, marginBottom: 14 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 5 },
  summaryMuted: { fontSize: 11, color: C.muted },
  separator: { height: 1, backgroundColor: C.line, marginVertical: 11 },
  totalLabel: { fontSize: 12, fontWeight: '800', color: C.text },
  totalValue: { fontSize: 15, fontWeight: '900', color: C.blue },
  hint: { fontSize: 10, color: C.muted, lineHeight: 16, marginTop: 10 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filter: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: C.white },
  filterActive: { backgroundColor: C.blue },
  filterText: { fontSize: 11, color: C.muted, fontWeight: '700' },
  filterTextActive: { color: C.white },
  orderCard: { backgroundColor: C.white, borderRadius: 16, padding: 15, marginBottom: 12 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { fontSize: 11, fontWeight: '900', color: C.navy },
  orderService: { fontSize: 15, fontWeight: '800', color: C.text, marginTop: 13 },
  orderMeta: { fontSize: 10, color: C.muted, marginTop: 5 },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line },
  orderTotal: { fontSize: 13, fontWeight: '900', color: C.blue },
  detailLink: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  detailLinkText: { fontSize: 11, fontWeight: '800', color: C.blue },
  empty: { textAlign: 'center', color: C.muted, marginTop: 30, fontSize: 12 },
  detailOrderHead: { backgroundColor: C.white, borderRadius: 17, padding: 16, marginBottom: 14 },
  timelineRow: { flexDirection: 'row', gap: 12, marginBottom: 18, alignItems: 'flex-start' },
  timelineMark: { width: 23, height: 23, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  timelineTitle: { fontSize: 12, fontWeight: '800', color: C.muted },
  timelineSub: { fontSize: 10, color: C.muted, marginTop: 4 },
  profileCard: { alignItems: 'center', backgroundColor: C.white, borderRadius: 18, padding: 22, marginVertical: 17 },
  profileAvatar: { width: 70, height: 70, borderRadius: 25, backgroundColor: C.blueLight, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 16, fontWeight: '900', color: C.navy, marginTop: 12 },
  profileEmail: { fontSize: 11, color: C.muted, marginTop: 4 },
  member: { fontSize: 10, fontWeight: '800', color: C.blue, backgroundColor: C.blueLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, marginTop: 10 },
  menuCard: { backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  menuText: { flex: 1, fontSize: 12, fontWeight: '700', color: C.text },
  menuSub: { fontSize: 11, color: C.muted, marginTop: 2 },
  cancelBtn: { borderRadius: 13, minHeight: 50, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: C.muted },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 14, padding: 16, marginTop: 15 },
  logoutText: { fontSize: 12, fontWeight: '800', color: C.red },
  version: { fontSize: 10, color: C.muted, textAlign: 'center', marginTop: 24 },
});
