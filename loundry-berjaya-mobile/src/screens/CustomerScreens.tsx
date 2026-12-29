import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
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

function notify(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export function ServiceDetailScreen({ route, navigation }: DetailProps) {
  const [item, setItem] = useState<Layanan | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchService = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await layananApi.getByKode(route.params.serviceId);
      setItem(data);
    } catch (error: any) {
      setErrorMsg(error?.message || 'Gagal memuat detail layanan.');
    } finally {
      setIsLoading(false);
    }
  }, [route.params.serviceId]);

  useEffect(() => {
    fetchService();
  }, [fetchService]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  if (errorMsg || !item) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{errorMsg || 'Layanan tidak ditemukan.'}</Text>
        <PrimaryButton title="Coba lagi" onPress={fetchService} style={{ marginTop: 14 }} />
      </View>
    );
  }

  const visual = getServiceVisual(item);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={[styles.detailArt, { backgroundColor: visual.color }]}>
        <Ionicons name={visual.icon as any} size={75} color={C.navy} />
      </View>
      <Text style={styles.title}>{item.nama_layanan}</Text>
      <Text style={styles.description}>
        Kode layanan {item.kode_layanan} · Status {item.status_layanan}
      </Text>

      <View style={styles.infoRow}>
        <IconBox name="cash-outline" />
        <View style={{ flex: 1 }}>
          <Text style={styles.infoLabel}>Harga layanan</Text>
          <Text style={styles.infoValue}>
            Rp{Number(item.harga_layanan).toLocaleString('id-ID')} / {item.berat_kg} kg
          </Text>
        </View>
      </View>

      <View style={styles.infoRow}>
        <IconBox name="time-outline" background="#FFF3E2" color="#C77B19" />
        <View style={{ flex: 1 }}>
          <Text style={styles.infoLabel}>Estimasi pengerjaan</Text>
          <Text style={styles.infoValue}>{item.estimasi_pengerjaan_hari} hari</Text>
        </View>
      </View>

      <View style={styles.note}>
        <Ionicons name="information-circle-outline" size={18} color={C.blue} />
        <Text style={styles.noteText}>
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
  const [qtyText, setQtyText] = useState<string>('1');
  const [note, setNote] = useState<string>('');
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadServices = useCallback(async () => {
    setIsLoadingServices(true);
    try {
      const data = await layananApi.getAll();
      const active = data.filter((l) => l.status_layanan?.toLowerCase() === 'aktif');
      const list = active.length > 0 ? active : data;
      setServices(list);
      if (list.length > 0) {
        const preferred =
          route.params.serviceId && list.some((l) => l.kode_layanan === route.params.serviceId)
            ? route.params.serviceId
            : list[0].kode_layanan;
        setSelected((prev) => prev || preferred);
      }
    } catch (error: any) {
      notify('Gagal Memuat Layanan', error?.message || 'Tidak dapat mengambil daftar layanan.');
    } finally {
      setIsLoadingServices(false);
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
      notify('Belum Masuk', 'Silakan masuk terlebih dahulu untuk membuat pesanan.');
      return;
    }
    if (!service) {
      notify('Layanan Kosong', 'Pilih layanan terlebih dahulu.');
      return;
    }

    const now = new Date();
    const estimasiDate = new Date(now);
    estimasiDate.setDate(estimasiDate.getDate() + (Number(service.estimasi_pengerjaan_hari) || 1));

    setIsSubmitting(true);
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

      notify('Pesanan Berhasil Dibuat', `Kode pesanan Anda: ${created.kode_pesanan}`);
      navigation.navigate('MainApp', { screen: 'Pesanan' } as never);
    } catch (error: any) {
      notify('Gagal Membuat Pesanan', error?.message || 'Terjadi kesalahan saat menyimpan pesanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingServices) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Buat pesanan</Text>
      <Text style={styles.description}>Pilih layanan dan tentukan jumlah paket cucianmu.</Text>

      <Text style={styles.label}>Pilih layanan</Text>
      {services.map((item, idx) => {
        const visual = getServiceVisual(item, idx);
        const isSelected = selected === item.kode_layanan;
        return (
          <TouchableOpacity
            key={item.kode_layanan}
            onPress={() => setSelected(item.kode_layanan)}
            style={[styles.option, isSelected && styles.optionSelected]}
          >
            <View style={[styles.smallIcon, { backgroundColor: visual.color }]}>
              <Ionicons name={visual.icon as any} size={21} color={C.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionName}>{item.nama_layanan}</Text>
              <Text style={styles.optionMeta}>
                Rp{Number(item.harga_layanan).toLocaleString('id-ID')} / {item.berat_kg} kg ·{' '}
                {item.estimasi_pengerjaan_hari} hari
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

      <Text style={styles.label}>Jumlah paket (qty)</Text>
      <TextInput
        keyboardType="number-pad"
        value={qtyText}
        onChangeText={setQtyText}
        style={styles.input}
        placeholder="Contoh: 1"
      />

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        style={[styles.input, styles.textArea]}
        multiline
        placeholder="Contoh: pisahkan pakaian putih"
        textAlignVertical="top"
      />

      {service ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Ringkasan pesanan</Text>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryMuted}>
              {service.nama_layanan} × {qty} ({totalBerat} kg)
            </Text>
            <Text style={styles.summaryMuted}>Rp{totalHarga.toLocaleString('id-ID')}</Text>
          </View>
          <View style={styles.separatorLine} />
          <View style={styles.summaryLine}>
            <Text style={styles.totalLabel}>Total estimasi</Text>
            <Text style={styles.totalValue}>Rp{totalHarga.toLocaleString('id-ID')}</Text>
          </View>
        </View>
      ) : null}

      <PrimaryButton
        title="Kirim pesanan"
        loading={isSubmitting}
        disabled={!service}
        onPress={handleSubmit}
      />
      <Text style={styles.hint}>* Total akhir akan disesuaikan dengan hasil penimbangan di outlet.</Text>
    </ScrollView>
  );
}

export function MyOrdersScreen({ navigation }: any) {
  const { customer } = useAuth();
  const [filter, setFilter] = useState<string>('Semua');
  const [orders, setOrders] = useState<Pesanan[]>([]);
  const [services, setServices] = useState<Layanan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchOrders = useCallback(async (refresh = false) => {
    if (!refresh) setIsLoading(true);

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
      notify('Gagal Memuat Pesanan', error?.message || 'Tidak dapat menghubungi server.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [customer]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchOrders(true);
  }, [fetchOrders]);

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

  if (isLoading && orders.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.blue} />
        <Text style={[styles.orderMeta, { marginTop: 12 }]}>Memuat daftar pesanan...</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.content}
      data={list}
      keyExtractor={(item) => item.kode_pesanan}
      ItemSeparatorComponent={() => <View style={styles.listSeparator} />}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={C.blue} />
      }
      ListHeaderComponent={
        <>
          <Text style={styles.title}>Pesanan saya</Text>
          <Text style={styles.description}>Pantau proses Loundry dan lihat riwayat pesananmu.</Text>

          <View style={styles.filters}>
            {['Semua', 'Menunggu', 'Diproses', 'Selesai'].map((x) => (
              <TouchableOpacity
                key={x}
                onPress={() => setFilter(x)}
                style={[styles.filter, filter === x && styles.filterActive]}
              >
                <Text style={[styles.filterText, filter === x && styles.filterTextActive]}>{x}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>Belum ada pesanan pada kategori ini.</Text>
      }
      renderItem={({ item: order }) => (
        <TouchableOpacity
          style={styles.orderCard}
          onPress={() => navigation.navigate('OrderDetail', { orderId: order.kode_pesanan })}
        >
          <View style={styles.orderTop}>
            <Text style={styles.orderCode}>{order.kode_pesanan}</Text>
            <StatusPill status={order.status_pesanan} />
          </View>
          <Text style={styles.orderService}>{getServiceLabel(order)}</Text>
          <Text style={styles.orderMeta}>
            {formatDisplayDate(order.tanggal_pesanan)} · {order.total_berat_kg} kg
          </Text>
          <View style={styles.orderBottom}>
            <Text style={styles.orderTotal}>Rp{Number(order.total_harga).toLocaleString('id-ID')}</Text>
            <View style={styles.detailLink}>
              <Text style={styles.detailLinkText}>Detail</Text>
              <Ionicons name="chevron-forward" size={14} color={C.blue} />
            </View>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

export function OrderDetailScreen({ route }: OrderProps) {
  const [order, setOrder] = useState<Pesanan | null>(null);
  const [services, setServices] = useState<Layanan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadOrder = useCallback(async () => {
    setIsLoading(true);
    try {
      const [orderData, serviceData] = await Promise.all([
        pesananApi.getByKode(route.params.orderId),
        layananApi.getAll(),
      ]);
      setOrder(orderData);
      setServices(serviceData);
    } catch (error: any) {
      notify('Gagal Memuat Detail', error?.message || 'Tidak dapat memuat detail pesanan.');
    } finally {
      setIsLoading(false);
    }
  }, [route.params.orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={C.blue} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Pesanan tidak ditemukan.</Text>
        <PrimaryButton title="Coba lagi" onPress={loadOrder} style={{ marginTop: 14 }} />
      </View>
    );
  }

  const statusLower = (order.status_pesanan || '').toLowerCase();
  const steps = ['Pesanan diterima', 'Sedang diproses', 'Selesai'];
  const active =
    statusLower === 'selesai' || statusLower === 'diambil'
      ? 2
      : statusLower === 'diproses'
        ? 1
        : 0;

  const getServiceName = (kode: string) => {
    const found = services.find((l) => l.kode_layanan === kode);
    return found ? found.nama_layanan : kode;
  };

  const titleService = order.detail?.[0]
    ? getServiceName(order.detail[0].kode_layanan)
    : 'Layanan Laundry';

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.detailOrderHead}>
        <Text style={styles.orderCode}>{order.kode_pesanan}</Text>
        <View style={{ marginTop: 8 }}>
          <StatusPill status={order.status_pesanan} />
        </View>
        <Text style={styles.orderService}>{titleService}</Text>
        <Text style={styles.orderMeta}>Dibuat pada {formatDisplayDate(order.tanggal_pesanan)}</Text>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Status pengerjaan</Text>
        {steps.map((step, i) => (
          <View key={step} style={styles.timelineRow}>
            <View style={[styles.timelineMark, i > active && { backgroundColor: C.line }]}>
              {i <= active ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.timelineTitle, i <= active && { color: C.navy }]}>{step}</Text>
              {i === active && (
                <Text style={styles.timelineSub}>Status saat ini: {order.status_pesanan}</Text>
              )}
            </View>
          </View>
        ))}
      </View>

      {order.detail && order.detail.length > 0 ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Rincian layanan</Text>
          {order.detail.map((d, idx) => (
            <View key={`${d.kode_layanan}-${idx}`} style={styles.summaryLine}>
              <Text style={styles.summaryMuted}>
                {getServiceName(d.kode_layanan)} × {d.qty}
              </Text>
              <Text style={styles.infoValue}>Rp{Number(d.subtotal_harga).toLocaleString('id-ID')}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Informasi pesanan</Text>
        <View style={styles.summaryLine}>
          <Text style={styles.summaryMuted}>Berat</Text>
          <Text style={styles.infoValue}>{order.total_berat_kg} kg</Text>
        </View>
        <View style={styles.summaryLine}>
          <Text style={styles.summaryMuted}>Estimasi selesai</Text>
          <Text style={styles.infoValue}>{formatDisplayDate(order.estimasi_selesai)}</Text>
        </View>
        <View style={styles.summaryLine}>
          <Text style={styles.summaryMuted}>Pembayaran</Text>
          <Text style={styles.infoValue}>{order.status_pembayaran}</Text>
        </View>
        {order.catatan_pesanan ? (
          <View style={styles.summaryLine}>
            <Text style={styles.summaryMuted}>Catatan</Text>
            <Text style={styles.infoValue}>{order.catatan_pesanan}</Text>
          </View>
        ) : null}
        <View style={styles.separatorLine} />
        <View style={styles.summaryLine}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>Rp{Number(order.total_harga).toLocaleString('id-ID')}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

export function ProfileScreen() {
  const { customer, updateProfile, signOut } = useAuth();
  const [editing, setEditing] = useState<boolean>(false);
  const [nama, setNama] = useState<string>(customer?.nama_pelanggan || '');
  const [telepon, setTelepon] = useState<string>(customer?.nomor_telepon_pelanggan || '');
  const [email, setEmail] = useState<string>(customer?.email_pelanggan || '');
  const [alamat, setAlamat] = useState<string>(customer?.alamat_pelanggan || '');
  const [saving, setSaving] = useState<boolean>(false);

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
      notify('Validasi', 'Nama dan nomor telepon wajib diisi.');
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
      notify('Berhasil', 'Data profil berhasil diperbarui.');
    } catch (error: any) {
      notify('Gagal Menyimpan', error?.message || 'Tidak dapat memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm('Apakah Anda yakin ingin keluar dari aplikasi?')) {
        void signOut();
      }
      return;
    }

    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar dari aplikasi?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profil saya</Text>
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}>
          <Ionicons name="person" size={32} color={C.blue} />
        </View>
        <Text style={styles.profileName}>{customer?.nama_pelanggan || 'Pelanggan Loundry'}</Text>
        <Text style={styles.profileEmail}>
          {customer?.email_pelanggan || customer?.nomor_telepon_pelanggan || '-'}
        </Text>
        <Text style={styles.member}>{customer?.kode_pelanggan || 'Pelanggan'}</Text>
      </View>

      {editing ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Ubah informasi pribadi</Text>
          <Text style={styles.label}>Nama lengkap</Text>
          <TextInput value={nama} onChangeText={setNama} style={styles.input} />
          <Text style={styles.label}>Nomor telepon</Text>
          <TextInput value={telepon} onChangeText={setTelepon} keyboardType="phone-pad" style={styles.input} />
          <Text style={styles.label}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" style={styles.input} />
          <Text style={styles.label}>Alamat</Text>
          <TextInput value={alamat} onChangeText={setAlamat} style={styles.input} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={styles.cancelBtnText}>Batal</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <PrimaryButton title="Simpan" loading={saving} onPress={handleSave} />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.menuCard}>
          <TouchableOpacity style={styles.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="person-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuText}>Informasi pribadi</Text>
              <Text style={styles.menuSub}>{customer?.nama_pelanggan || '-'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="call-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuText}>Nomor telepon</Text>
              <Text style={styles.menuSub}>{customer?.nomor_telepon_pelanggan || '-'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => setEditing(true)}>
            <Ionicons name="location-outline" size={20} color={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={styles.menuText}>Alamat</Text>
              <Text style={styles.menuSub}>{customer?.alamat_pelanggan || 'Belum diisi'}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, { borderBottomWidth: 0 }]}
            onPress={() =>
              notify('Bantuan', 'Hubungi kasir Loundry Berjaya jika memerlukan bantuan terkait pesanan Anda.')
            }
          >
            <Ionicons name="help-circle-outline" size={20} color={C.blue} />
            <Text style={styles.menuText}>Bantuan</Text>
            <Ionicons name="chevron-forward" size={17} color={C.muted} />
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity style={styles.logout} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={19} color={C.red} />
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>
      <Text style={styles.version}>Loundry Berjaya Mobile · Versi 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 20, paddingBottom: 35 },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  listSeparator: { height: 12 },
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
  separatorLine: { height: 1, backgroundColor: C.line, marginVertical: 11 },
  totalLabel: { fontSize: 12, fontWeight: '800', color: C.text },
  totalValue: { fontSize: 15, fontWeight: '900', color: C.blue },
  hint: { fontSize: 10, color: C.muted, lineHeight: 16, marginTop: 10 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filter: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, backgroundColor: C.white },
  filterActive: { backgroundColor: C.blue },
  filterText: { fontSize: 11, color: C.muted, fontWeight: '700' },
  filterTextActive: { color: C.white },
  orderCard: { backgroundColor: C.white, borderRadius: 16, padding: 15 },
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
