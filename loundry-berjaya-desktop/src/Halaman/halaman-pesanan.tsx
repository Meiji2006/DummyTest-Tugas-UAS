import React, { useState, useEffect } from 'react';
import axios from 'axios';

// --- INTERFACES ---
interface PesananHeaderData {
  id_pesanan?: number;
  kode_pesanan?: string; 
  kode_pelanggan: string;
  tanggal_pesanan: string;
  catatan_pesanan: string;
  estimasi_selesai: string;
  status_pesanan: string;
  total_berat_kg: string;
  total_harga: string;
  status_pembayaran: string;
}

interface PelangganBaruData {
  nama_pelanggan: string;
  nomor_telepon_pelanggan: string;
}

interface DetailPesananItem {
  kode_layanan: string;
  nama_layanan: string;
  harga_satuan: number;
  berat_satuan: number;
  qty: number;
  catatan_pemesanan: string;
  subtotal_harga: number;
}

// --- CONFIG ---
const API_PESANAN_URL = 'http://localhost:3000/api/pesanan';
const API_PELANGGAN_URL = 'http://localhost:3000/api/pelanggan';
const API_LAYANAN_URL = 'http://localhost:3000/api/layanan';

const getTodayDateTime = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const hours = String(today.getHours()).padStart(2, '0');
  const minutes = String(today.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

// Fungsi pembantu untuk memisahkan tanggal dan jam menjadi atas-bawah
const renderWaktuAtasBawah = (datetimeStr: string) => {
  if (!datetimeStr || datetimeStr === '-') return '-';
  const cleanStr = datetimeStr.replace('T', ' ');
  const parts = cleanStr.split(' ');
  if (parts.length === 2) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ color: '#0f172a' }}>{parts[0]}</span>
        <span style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{parts[1]}</span>
      </div>
    );
  }
  return cleanStr;
};

const Pesanan: React.FC = () => {
  // --- STATES DATA UTAMA ---
  const [daftarPesanan, setDaftarPesanan] = useState<PesananHeaderData[]>([]);
  const [daftarPelanggan, setDaftarPelanggan] = useState<any[]>([]);
  const [daftarLayanan, setDaftarLayanan] = useState<any[]>([]);
  const [searchTermPesanan, setSearchTermPesanan] = useState('');

  const [sortConfig, setSortConfig] = useState<{ key: keyof PesananHeaderData | 'nama_pelanggan' | null, direction: 'asc' | 'desc' }>({
    key: 'kode_pesanan',
    direction: 'desc' 
  });

  // --- STATES KONTROL UI ---
  const [isEditing, setIsEditing] = useState(false);
  const [tahapPesanan, setTahapPesanan] = useState<'layanan' | 'pelanggan'>('layanan'); 
  const [isPelangganDropdownOpen, setIsPelangganDropdownOpen] = useState(false);
  const [isMenuPelangganOpen, setIsMenuPelangganOpen] = useState(false);
  const [searchPelanggan, setSearchPelanggan] = useState(''); 
  const [isModalOpen, setIsModalOpen] = useState(false);

  // --- STATES FORM ---
  const [formPelangganBaru, setFormPelangganBaru] = useState<PelangganBaruData>({
    nama_pelanggan: '',
    nomor_telepon_pelanggan: ''
  });

  const [formData, setFormData] = useState<PesananHeaderData>({
    kode_pelanggan: '',
    tanggal_pesanan: getTodayDateTime(),
    catatan_pesanan: '',
    estimasi_selesai: getTodayDateTime(),
    status_pesanan: 'Menunggu',
    total_berat_kg: '0',
    total_harga: '0',
    status_pembayaran: 'Belum Lunas'
  });

  const [keranjangLayanan, setKeranjangLayanan] = useState<DetailPesananItem[]>([]);
  const [inputLayanan, setInputLayanan] = useState({
    kode_layanan: '',
    qty: 1,
    catatan_pemesanan: ''
  });
  
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // --- FUNGSI FETCH DATA ---
  const fetchData = async () => {
    try {
      const resPesanan = await axios.get(API_PESANAN_URL).catch(() => ({ data: { data: [] } }));
      const resPelanggan = await axios.get(API_PELANGGAN_URL).catch(() => ({ data: { data: [] } }));
      const resLayanan = await axios.get(API_LAYANAN_URL).catch(() => ({ data: { data: [] } }));

      setDaftarPesanan(resPesanan.data.data || []);
      setDaftarPelanggan(resPelanggan.data.data || []);
      setDaftarLayanan(resLayanan.data.data || []);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- EFEK: AUTO HITUNG TOTAL HARGA, BERAT, DAN ESTIMASI TANGGAL ---
  useEffect(() => {
    let tHarga = 0;
    let tBerat = 0;
    let maxEstimasiHari = 0; 

    keranjangLayanan.forEach(item => {
      tHarga += item.subtotal_harga;
      tBerat += (item.berat_satuan * item.qty);
      
      const layananMaster = daftarLayanan.find(l => l.kode_layanan === item.kode_layanan);
      if (layananMaster) {
        const estimasi = parseInt(layananMaster.estimasi_pengerjaan_hari) || 0;
        if (estimasi > maxEstimasiHari) {
          maxEstimasiHari = estimasi; 
        }
      }
    });

    let newEstimasiTanggal = formData.estimasi_selesai;
    
    if (keranjangLayanan.length > 0 && maxEstimasiHari > 0) {
      const orderDate = new Date(formData.tanggal_pesanan);
      
      // --- LOGIKA JAM OPERASIONAL (07:00 - 20:00) ---
      const jamBuka = 7;
      const jamTutup = 20; // 20 = Jam 8 Malam
      
      // 1. Sesuaikan waktu mulai jika di luar jam operasional
      if (orderDate.getHours() >= jamTutup) {
        orderDate.setDate(orderDate.getDate() + 1);
        orderDate.setHours(jamBuka, orderDate.getMinutes());
      } else if (orderDate.getHours() < jamBuka) {
        orderDate.setHours(jamBuka, orderDate.getMinutes());
      }

      // 2. Tambahkan 8 jam secara bertahap sesuai jam operasional
      let sisaJam = 8;
      while (sisaJam > 0) {
        orderDate.setHours(orderDate.getHours() + 1);
        
        if (orderDate.getHours() >= jamTutup) {
          orderDate.setDate(orderDate.getDate() + 1);
          orderDate.setHours(jamBuka);
        }
        sisaJam--;
      }
      // --- AKHIR LOGIKA JAM OPERASIONAL ---

      const tambahanHari = maxEstimasiHari > 0 ? maxEstimasiHari - 1 : 0; 
      orderDate.setDate(orderDate.getDate() + tambahanHari);
      
      const year = orderDate.getFullYear();
      const month = String(orderDate.getMonth() + 1).padStart(2, '0');
      const day = String(orderDate.getDate()).padStart(2, '0');
      const hours = String(orderDate.getHours()).padStart(2, '0');
      const minutes = String(orderDate.getMinutes()).padStart(2, '0');
      
      newEstimasiTanggal = `${year}-${month}-${day}T${hours}:${minutes}`;
    } else if (keranjangLayanan.length === 0) {
      newEstimasiTanggal = formData.tanggal_pesanan;
    }

    setFormData(prev => {
      if (
        prev.total_harga !== tHarga.toString() ||
        prev.total_berat_kg !== tBerat.toString() ||
        prev.estimasi_selesai !== newEstimasiTanggal
      ) {
        return {
          ...prev,
          total_harga: tHarga.toString(),
          total_berat_kg: tBerat.toString(),
          estimasi_selesai: newEstimasiTanggal
        };
      }
      return prev;
    });
  }, [keranjangLayanan, formData.tanggal_pesanan, daftarLayanan]);

  // --- HANDLERS TAHAP PELANGGAN & FORM ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handlePelangganInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormPelangganBaru({ ...formPelangganBaru, [name]: value });
  };

  // --- HANDLERS TAHAP LAYANAN (KERANJANG) ---
  const handleInputKeranjangChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setInputLayanan({ ...inputLayanan, [name]: value });
  };

  const handleTambahKeKeranjang = () => {
    if (!inputLayanan.kode_layanan) {
      alert('Pilih layanan terlebih dahulu!');
      return;
    }
    if (inputLayanan.qty <= 0) {
      alert('Quantity harus lebih dari 0!');
      return;
    }

    const layananTerpilih = daftarLayanan.find(l => l.kode_layanan === inputLayanan.kode_layanan);
    if (!layananTerpilih) return;

    const isDuplicate = keranjangLayanan.findIndex(item => item.kode_layanan === inputLayanan.kode_layanan);
    if (isDuplicate !== -1 && editingIndex !== isDuplicate) {
        alert('Layanan ini sudah ada di keranjang. Silakan edit jumlahnya dari daftar di bawah.');
        return;
    }

    const subtotal = Number(layananTerpilih.harga_layanan) * inputLayanan.qty;
    const newItem: DetailPesananItem = {
      kode_layanan: layananTerpilih.kode_layanan,
      nama_layanan: layananTerpilih.nama_layanan,
      harga_satuan: Number(layananTerpilih.harga_layanan),
      berat_satuan: Number(layananTerpilih.berat_kg),
      qty: inputLayanan.qty,
      catatan_pemesanan: inputLayanan.catatan_pemesanan,
      subtotal_harga: subtotal
    };

    if (editingIndex !== null) {
      const newKeranjang = [...keranjangLayanan];
      newKeranjang[editingIndex] = newItem;
      setKeranjangLayanan(newKeranjang);
      setEditingIndex(null);
    } else {
      setKeranjangLayanan([...keranjangLayanan, newItem]);
    }
    
    setInputLayanan({
      kode_layanan: '',
      qty: 1,
      catatan_pemesanan: ''
    });
  };

  const handleEditDariKeranjang = (index: number) => {
    const item = keranjangLayanan[index];
    setInputLayanan({
      kode_layanan: item.kode_layanan,
      qty: item.qty,
      catatan_pemesanan: item.catatan_pemesanan
    });
    setEditingIndex(index);
  };

  const handleHapusDariKeranjang = (index: number) => {
    const newKeranjang = [...keranjangLayanan];
    newKeranjang.splice(index, 1);
    setKeranjangLayanan(newKeranjang);
    
    if (editingIndex === index) {
      setEditingIndex(null);
      setInputLayanan({ kode_layanan: '', qty: 1, catatan_pemesanan: '' });
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
  };

  // --- NAVIGASI ANTAR TAHAP ---
  const handleLanjutPelanggan = () => {
    if (keranjangLayanan.length === 0) {
      alert('Keranjang cucian masih kosong! Silakan tambah minimal 1 layanan sebelum melanjutkan.');
      return;
    }
    setTahapPesanan('pelanggan');
  };

  const handleKembaliLayanan = () => {
    setTahapPesanan('layanan');
  };

  // --- FINAL SUBMIT KE DATABASE ---
  const handleSimpanFinal = async () => {
    if (!formData.kode_pelanggan) {
      alert('Silakan cari atau pilih pelanggan terlebih dahulu!');
      return;
    }
    if (keranjangLayanan.length === 0) {
      alert('Keranjang cucian masih kosong!');
      return;
    }

    const payload = {
      ...formData,
      tanggal_pesanan: formData.tanggal_pesanan.replace('T', ' '),
      estimasi_selesai: formData.estimasi_selesai.replace('T', ' '),
      detail: keranjangLayanan
    };

    try {
      if (isEditing && formData.kode_pesanan) {
        await axios.put(`${API_PESANAN_URL}/${formData.kode_pesanan}`, payload);
        alert('Pesanan berhasil diperbarui!');
      } else {
        await axios.post(API_PESANAN_URL, payload);
        alert('Pesanan berhasil dibuat!');
      }
      
      fetchData();
      handleBatalEdit(); 
    } catch (error: any) {
      console.error("Error menyimpan pesanan:", error);
      alert(error.response?.data?.message || 'Gagal menyimpan pesanan. Cek console.');
    }
  };

  // --- HANDLER EDIT & HAPUS PESANAN ---
  const handleEditPesanan = (pesanan: any) => {
    const tglPesananEdit = pesanan.tanggal_pesanan ? pesanan.tanggal_pesanan.replace(' ', 'T') : getTodayDateTime();
    const estimasiEdit = pesanan.estimasi_selesai ? pesanan.estimasi_selesai.replace(' ', 'T') : getTodayDateTime();

    setFormData({
      id_pesanan: pesanan.id_pesanan,
      kode_pesanan: pesanan.kode_pesanan,
      kode_pelanggan: pesanan.kode_pelanggan,
      tanggal_pesanan: tglPesananEdit,
      catatan_pesanan: pesanan.catatan_pesanan || '',
      estimasi_selesai: estimasiEdit,
      status_pesanan: pesanan.status_pesanan,
      total_berat_kg: pesanan.total_berat_kg,
      total_harga: pesanan.total_harga,
      status_pembayaran: pesanan.status_pembayaran
    });

    const enrichedDetail = (pesanan.detail || []).map((item: any) => {
      const layananMaster = daftarLayanan.find(l => l.kode_layanan === item.kode_layanan);
      return {
        kode_layanan: item.kode_layanan,
        nama_layanan: layananMaster ? layananMaster.nama_layanan : item.kode_layanan, 
        harga_satuan: layananMaster ? Number(layananMaster.harga_layanan) : 0,
        berat_satuan: layananMaster ? Number(layananMaster.berat_kg) : 0,
        qty: item.qty,
        catatan_pemesanan: item.catatan_pemesanan || '',
        subtotal_harga: item.subtotal_harga
      };
    });

    setKeranjangLayanan(enrichedDetail);
    setIsEditing(true);
    setEditingIndex(null); 
    setTahapPesanan('pelanggan'); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHapusPesanan = async (kode: string) => {
    if (window.confirm(`Yakin ingin menghapus pesanan dengan kode ${kode}? Semua rincian layanannya juga akan ikut terhapus.`)) {
      try {
        await axios.delete(`${API_PESANAN_URL}/${kode}`);
        fetchData();
      } catch (error: any) {
        console.error("Gagal menghapus pesanan:", error);
        alert('Gagal menghapus pesanan.');
      }
    }
  };

  const handleBatalEdit = () => {
    setIsEditing(false);
    setTahapPesanan('layanan');
    setKeranjangLayanan([]);
    setEditingIndex(null);
    setInputLayanan({ kode_layanan: '', qty: 1, catatan_pemesanan: '' });
    setFormData({
      kode_pelanggan: '',
      tanggal_pesanan: getTodayDateTime(),
      catatan_pesanan: '',
      estimasi_selesai: getTodayDateTime(),
      status_pesanan: 'Menunggu',
      total_berat_kg: '0',
      total_harga: '0',
      status_pembayaran: 'Belum Lunas'
    });
  };

  const handleSimpanPelangganBaru = async () => {
    if (!formPelangganBaru.nama_pelanggan || !formPelangganBaru.nomor_telepon_pelanggan) {
      alert('Nama dan Nomor Telepon wajib diisi!');
      return;
    }

    try {
      const tanggalPelangganDateOnly = new Date().toISOString().split('T')[0];

      const response = await axios.post(API_PELANGGAN_URL, {
        nama_pelanggan: formPelangganBaru.nama_pelanggan,
        nomor_telepon_pelanggan: formPelangganBaru.nomor_telepon_pelanggan,
        tanggal_registrasi_pelanggan: tanggalPelangganDateOnly
      });

      const pelangganBaru = response.data.data;
      await fetchData();

      if (pelangganBaru && pelangganBaru.kode_pelanggan) {
        setFormData(prev => ({ ...prev, kode_pelanggan: pelangganBaru.kode_pelanggan }));
      }

      setIsModalOpen(false);
      setFormPelangganBaru({ nama_pelanggan: '', nomor_telepon_pelanggan: '' });
      alert('Pelanggan berhasil didaftarkan dan dipilih otomatis.');

    } catch (error: any) {
      console.error("Error menyimpan pelanggan baru:", error);
      alert(error.response?.data?.message || 'Gagal menyimpan pelanggan.');
    }
  };

  const handleSort = (key: keyof PesananHeaderData | 'nama_pelanggan') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'; 
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof PesananHeaderData | 'nama_pelanggan') => {
    if (sortConfig.key === key) {
      return sortConfig.direction === 'asc' ? ' 🔼' : ' 🔽';
    }
    return '';
  };

  // --- FILTER (PENCARIAN) & PENAMPILAN DATA ---
  const filteredPilihanPelanggan = daftarPelanggan.filter(p => 
    (p.nama_pelanggan?.toLowerCase() || '').includes(searchPelanggan.toLowerCase()) ||
    (p.kode_pelanggan?.toLowerCase() || '').includes(searchPelanggan.toLowerCase()) ||
    (p.nomor_telepon_pelanggan?.toLowerCase() || '').includes(searchPelanggan.toLowerCase())
  );

  const selectedPelangganObj = daftarPelanggan.find(p => p.kode_pelanggan === formData.kode_pelanggan);

  const filteredPesanan = daftarPesanan.filter(pesanan => {
    const search = searchTermPesanan.toLowerCase();
    const pelanggan = daftarPelanggan.find(p => p.kode_pelanggan === pesanan.kode_pelanggan);
    const namaPelanggan = pelanggan?.nama_pelanggan?.toLowerCase() || '';
    const nomorTelepon = pelanggan?.nomor_telepon_pelanggan?.toLowerCase() || '';

    return (
      (pesanan.kode_pesanan?.toLowerCase() || '').includes(search) ||
      (pesanan.kode_pelanggan?.toLowerCase() || '').includes(search) ||
      (pesanan.status_pesanan?.toLowerCase() || '').includes(search) ||
      namaPelanggan.includes(search) ||
      nomorTelepon.includes(search)
    );
  });

  const sortedPesanan = [...filteredPesanan].sort((a, b) => {
    if (!sortConfig.key) return 0;
    
    let valA: string = '';
    let valB: string = '';

    if (sortConfig.key === 'nama_pelanggan') {
      const pelA = daftarPelanggan.find(p => p.kode_pelanggan === a.kode_pelanggan);
      const pelB = daftarPelanggan.find(p => p.kode_pelanggan === b.kode_pelanggan);
      valA = (pelA?.nama_pelanggan || '').toLowerCase();
      valB = (pelB?.nama_pelanggan || '').toLowerCase();
    } else {
      valA = String(a[sortConfig.key as keyof PesananHeaderData] || '').toLowerCase();
      valB = String(b[sortConfig.key as keyof PesananHeaderData] || '').toLowerCase();
    }

    if (sortConfig.key === 'total_harga') {
      const numA = parseFloat(valA) || 0;
      const numB = parseFloat(valB) || 0;
      if (numA < numB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (numA > numB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    }

    if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
    if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div>
      <div className="page-header">
        <h1>Buat & Kelola Pesanan</h1>
        <p>Catat transaksi pesanan laundry baru berdasarkan data pelanggan dan master layanan.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* ======================= KOTAK ATAS (FORM) ======================= */}
        <div className="card">
          
          <div className="card-title">
            {tahapPesanan === 'layanan' 
              ? (isEditing ? 'Edit Rincian Layanan (1/2)' : 'Pilih Rincian Layanan (1/2)') 
              : (isEditing ? 'Edit Data Pelanggan & Pesanan (2/2)' : 'Isi Data Pelanggan & Pesanan (2/2)')}
          </div>

          <div>
            {/* === TAHAP 1: LAYANAN (KERANJANG) === */}
            {tahapPesanan === 'layanan' && (
              <div>
                {!isEditing && (
                  <div className="alert-info-box">
                      ℹ️ Tentukan rincian cucian terlebih dahulu, data pelanggan akan diisi di tahap selanjutnya.
                  </div>
                )}

                {isEditing && (
                  <div className="form-group">
                    <label>Kode Pesanan (PK)</label>
                    <input type="text" value={formData.kode_pesanan || ''} readOnly className="form-input readonly" style={{ width: '50%' }} />
                  </div>
                )}

                <div className="form-keranjang-container">
                  <div className="form-keranjang-grid">
                    <div className="form-group-no-margin">
                      <label className="form-label-small">Pilih Layanan Cucian</label>
                      <select name="kode_layanan" value={inputLayanan.kode_layanan} onChange={handleInputKeranjangChange} className="form-input">
                        <option value="">-- Pilih Layanan --</option>
                        {daftarLayanan.map((l) => (
                          <option key={l.kode_layanan} value={l.kode_layanan}>
                            {l.nama_layanan} - Rp {Number(l.harga_layanan).toLocaleString('id-ID')}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group-no-margin">
                      <label className="form-label-small">Qty / Jumlah</label>
                      <input type="number" name="qty" value={inputLayanan.qty} onChange={handleInputKeranjangChange} className="form-input" min="1" />
                    </div>
                    
                    <div className="form-group-no-margin">
                      <label className="form-label-small">Catatan Khusus (Opsional)</label>
                      <input type="text" name="catatan_pemesanan" value={inputLayanan.catatan_pemesanan} onChange={handleInputKeranjangChange} className="form-input" placeholder="Misal: Jangan disetrika panas..." />
                    </div>

                    <button 
                      type="button" 
                      onClick={handleTambahKeKeranjang} 
                      className={editingIndex !== null ? "btn-keranjang-save" : "btn-keranjang-add"}
                    >
                      {editingIndex !== null ? '✔ Simpan' : '+ Tambah'}
                    </button>
                  </div>
                </div>

                <h4 className="rincian-header">Daftar Cucian ({keranjangLayanan.length} item)</h4>
                <div className="table-keranjang-wrapper">
                  <table className="table-keranjang">
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left' }}>Layanan</th>
                        <th style={{ textAlign: 'center' }}>Qty</th>
                        <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                        <th style={{ textAlign: 'right' }}>Subtotal</th>
                        <th style={{ textAlign: 'center' }}>Hapus</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keranjangLayanan.length === 0 ? (
                        <tr><td colSpan={5} className="empty-data">Belum ada rincian layanan yang ditambahkan ke keranjang.</td></tr>
                      ) : (
                        keranjangLayanan.map((item, idx) => (
                          <tr 
                            key={idx} 
                            className={editingIndex === idx ? "keranjang-row-editing" : "keranjang-row"}
                            onClick={() => handleEditDariKeranjang(idx)}
                            title="Klik baris ini untuk mengedit rincian"
                          >
                            <td>
                              <div style={{ fontWeight: 'bold', color: '#0f172a' }}>{item.nama_layanan}</div>
                              {item.catatan_pemesanan && <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '4px' }}>*Catatan: {item.catatan_pemesanan}</div>}
                            </td>
                            <td style={{ textAlign: 'center' }}>{item.qty}</td>
                            <td style={{ textAlign: 'right', color: '#64748b' }}>Rp {item.harga_satuan.toLocaleString('id-ID')}</td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#0f172a' }}>Rp {item.subtotal_harga.toLocaleString('id-ID')}</td>
                            <td style={{ textAlign: 'center' }}>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleHapusDariKeranjang(idx); }} 
                                className="btn-delete"
                                title="Hapus layanan ini"
                              >
                                <img className="delete-icon" src="/asset/bin.png"></img>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {keranjangLayanan.length > 0 && (
                      <tfoot className="table-keranjang-footer">
                        <tr>
                          <td colSpan={3} style={{ textAlign: 'right', fontSize: '15px' }}>TOTAL SEMENTARA:</td>
                          <td colSpan={2} style={{ textAlign: 'left', color: '#10b981', fontSize: '18px' }}>Rp {Number(formData.total_harga).toLocaleString('id-ID')}</td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                {/* PENATAAN TOMBOL TAHAP 1 */}
                <div className="nav-buttons-container">
                  {isEditing ? (
                    <>
                      <div className="nav-buttons-left">
                        <button type="button" onClick={handleBatalEdit} className="btn-nav-cancel">Batalkan</button>
                        <button type="button" onClick={handleSimpanFinal} className="btn-nav-save">✔ Simpan Perubahan</button>
                      </div>
                      <button type="button" onClick={handleLanjutPelanggan} className="btn-nav-next" style={{ flex: 1, marginLeft: '500px' }}>
                        Lanjut Isi Data Pelanggan ➔
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={handleLanjutPelanggan} className="btn-nav-next" style={{ width: '100%' }}>
                      Lanjut Isi Data Pelanggan ➔
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* === TAHAP 2: HEADER (PELANGGAN & DETAIL WAKTU) === */}
            {tahapPesanan === 'pelanggan' && (
              <form>
                <div className="tahap2-header-box">
                  <div>
                    <div style={{ color: '#166534', fontSize: '15px', fontWeight: 'bold', marginBottom: '4px' }}>
                      {isEditing ? `Mengedit Pesanan: ${formData.kode_pesanan}` : 'Pesanan Baru (Kode Dibuat Otomatis)'}
                    </div>
                    <div style={{ color: '#15803d', fontSize: '13px' }}>
                      ✅ {keranjangLayanan.length} Item Cucian berhasil ditambahkan
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '13px', color: '#15803d', fontWeight: 'bold', marginBottom: '4px' }}>TOTAL TAGIHAN</div>
                    <div style={{ fontWeight: 'bold', color: '#166534', fontSize: '26px' }}>Rp {Number(formData.total_harga).toLocaleString('id-ID')}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div className="form-group" style={{ position: 'relative' }}>
                    <label>Pilih Pelanggan (Wajib)</label>
                    <div className="pelanggan-selector-wrapper">
                      <div style={{ position: 'relative', flex: 1 }}>
                        <div onClick={() => { setIsPelangganDropdownOpen(!isPelangganDropdownOpen); setIsMenuPelangganOpen(false); }} className="form-input pelanggan-selector-box">
                          <span style={{ color: selectedPelangganObj ? '#0f172a' : '#94a3b8', fontWeight: selectedPelangganObj ? 'bold' : 'normal', fontSize: '14px' }}>
                            {selectedPelangganObj ? `${selectedPelangganObj.kode_pelanggan} - ${selectedPelangganObj.nama_pelanggan} (${selectedPelangganObj.nomor_telepon_pelanggan})` : '-- Cari atau Pilih Pelanggan --'}
                          </span>
                          <span style={{ fontSize: '12px', color: '#64748b' }}>▼</span>
                        </div>

                        {isPelangganDropdownOpen && (
                          <div className="pelanggan-dropdown-menu">
                            <div className="pelanggan-dropdown-header">
                              <input type="text" autoFocus placeholder="Cari nama, kode, atau no. telepon..." value={searchPelanggan} onChange={(e) => setSearchPelanggan(e.target.value)} className="form-input" style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }} />
                            </div>
                            
                            <ul className="pelanggan-dropdown-list">
                              {filteredPilihanPelanggan.length > 0 ? (
                                filteredPilihanPelanggan.map(p => (
                                  <li
                                    key={p.kode_pelanggan}
                                    className="pelanggan-dropdown-item"
                                    style={{ backgroundColor: formData.kode_pelanggan === p.kode_pelanggan ? '#eff6ff' : 'white' }}
                                    onClick={() => {
                                      setFormData(prev => ({ ...prev, kode_pelanggan: p.kode_pelanggan }));
                                      setIsPelangganDropdownOpen(false);
                                      setSearchPelanggan(''); 
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = formData.kode_pelanggan === p.kode_pelanggan ? '#eff6ff' : 'white'}
                                  >
                                    <div style={{ fontWeight: 'bold', color: '#0f172a' }}>{p.nama_pelanggan} <span style={{ fontWeight: 'normal', color: '#64748b', fontSize: '12px' }}>({p.nomor_telepon_pelanggan})</span></div>
                                    <div style={{ fontSize: '13px', color: '#64748b' }}>{p.kode_pelanggan}</div>
                                  </li>
                                ))
                              ) : (
                                <li style={{ padding: '15px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>Pelanggan tidak ditemukan.</li>
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                      
                      <div style={{ position: 'relative' }}>
                        <button type="button" onClick={() => { setIsMenuPelangganOpen(!isMenuPelangganOpen); setIsPelangganDropdownOpen(false); }} title="Opsi Pelanggan" className="btn-pelanggan-options">⋮</button>
                        {isMenuPelangganOpen && (
                          <div className="pelanggan-dropdown-menu" style={{ right: 0, left: 'auto', width: '220px', padding: '5px 0' }}>
                            <button type="button" onClick={() => { setIsMenuPelangganOpen(false); setIsModalOpen(true); }} className="btn-pelanggan-new">+ Buat Pelanggan Baru</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Catatan Pesanan Utama</label>
                    <input type="text" name="catatan_pesanan" value={formData.catatan_pesanan} onChange={handleInputChange} className="form-input" placeholder="Catatan khusus transaksi/pelanggan (opsional)..." />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
                  <div className="form-group">
                    <label>Waktu Pesanan</label>
                    <input type="datetime-local" name="tanggal_pesanan" value={formData.tanggal_pesanan} onChange={handleInputChange} readOnly={!isEditing} className={!isEditing ? "form-input readonly" : "form-input"} />
                  </div>
                  <div className="form-group">
                    <label>Estimasi Waktu Selesai</label>
                    <input type="datetime-local" name="estimasi_selesai" value={formData.estimasi_selesai} onChange={handleInputChange} className="form-input" />
                  </div>
                  <div className="form-group">
                    <label>Status Pesanan</label>
                    <select name="status_pesanan" value={formData.status_pesanan} onChange={handleInputChange} className="form-input">
                      <option value="Menunggu">Menunggu</option>
                      <option value="Berjalan">Berjalan</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status Pembayaran</label>
                    <select name="status_pembayaran" value={formData.status_pembayaran} onChange={handleInputChange} className="form-input">
                      <option value="Belum Lunas">Belum Lunas</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                  </div>
                </div>

                {/* PENATAAN TOMBOL TAHAP 2 (KIRI DAN KANAN DENGAN SPACE-BETWEEN) */}
                <div className="nav-buttons-container" style={{ marginTop: '20px' }}>
                  <button type="button" onClick={handleKembaliLayanan} className="btn-nav-back">🡨 Kembali ke Rincian Layanan</button>
                  <div className="nav-buttons-left">
                    {isEditing && <button type="button" onClick={handleBatalEdit} className="btn-nav-cancel">Batalkan</button>}
                    <button type="button" onClick={handleSimpanFinal} className="btn-nav-save" style={{ padding: '12px 32px', fontSize: '15px' }}>
                      {isEditing ? '✔ Simpan Pembaruan Pesanan' : '✔ Simpan Transaksi Baru'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* ======================= KOTAK BAWAH (TABEL DAFTAR PESANAN) ======================= */}
        <div className="card" style={{ paddingRight: '40px' }}>
          <div className="card-title">
            Daftar Pesanan Masuk
            <span className="count-badge">{sortedPesanan.length} Pesanan</span>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input type="text" placeholder="Cari kode pesanan, nama pelanggan, atau no. telepon..." value={searchTermPesanan} onChange={(e) => setSearchTermPesanan(e.target.value)} className="form-input" style={{ backgroundColor: '#f8fafc', maxWidth: '450px' }} />
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: '950px' }}>
              <thead>
                <tr>
                  <th onClick={() => handleSort('kode_pesanan')} style={{ width: '12%', cursor: 'pointer', textAlign: 'center' }}>Kode Pesanan{getSortIcon('kode_pesanan')}</th>
                  <th onClick={() => handleSort('nama_pelanggan')} style={{ width: '13%', cursor: 'pointer', textAlign: 'center' }}>Pelanggan{getSortIcon('nama_pelanggan')}</th>
                  <th onClick={() => handleSort('tanggal_pesanan')} style={{ width: '12%', cursor: 'pointer', textAlign: 'center' }}>Waktu Pesanan{getSortIcon('tanggal_pesanan')}</th>
                  <th onClick={() => handleSort('estimasi_selesai')} style={{ width: '12%', cursor: 'pointer', textAlign: 'center' }}>Waktu Estimasi{getSortIcon('estimasi_selesai')}</th>
                  <th onClick={() => handleSort('status_pesanan')} style={{ width: '10%', cursor: 'pointer', textAlign: 'center' }}>Status{getSortIcon('status_pesanan')}</th>
                  <th onClick={() => handleSort('total_harga')} style={{ width: '15%', cursor: 'pointer', textAlign: 'center' }}>Total Harga{getSortIcon('total_harga')}</th>
                  <th onClick={() => handleSort('status_pembayaran')} style={{ width: '13%', cursor: 'pointer', textAlign: 'center' }}>Pembayaran{getSortIcon('status_pembayaran')}</th>
                  <th style={{ width: '13%', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sortedPesanan.length === 0 ? (
                  <tr><td colSpan={8} className="empty-data">Pesanan tidak ditemukan.</td></tr>
                ) : (
                  sortedPesanan.map((item, idx) => {
                    const pelanggan = daftarPelanggan.find(p => p.kode_pelanggan === item.kode_pelanggan);

                    let waktuEstimasiTampil = item.estimasi_selesai;
                    
                    if (!waktuEstimasiTampil || waktuEstimasiTampil === '-') {
                      let maxHari = 0;
                      const rincian = (item as any).detail || []; 
                      
                      rincian.forEach((d: any) => {
                        const lay = daftarLayanan.find(l => l.kode_layanan === d.kode_layanan);
                        if (lay) {
                          const est = parseInt(lay.estimasi_pengerjaan_hari) || 0;
                          if (est > maxHari) maxHari = est;
                        }
                      });

                      const stringTanggal = item.tanggal_pesanan ? item.tanggal_pesanan.replace(' ', 'T') : '';
                      const orderDate = new Date(stringTanggal); 
                      
                      if (!isNaN(orderDate.getTime())) {
                        const tambahanHari = maxHari > 0 ? maxHari - 1 : 0;
                        orderDate.setDate(orderDate.getDate() + tambahanHari);
                        
                        const y = orderDate.getFullYear();
                        const m = String(orderDate.getMonth() + 1).padStart(2, '0');
                        const d = String(orderDate.getDate()).padStart(2, '0');
                        const h = String(orderDate.getHours()).padStart(2, '0');
                        const min = String(orderDate.getMinutes()).padStart(2, '0');
                        
                        waktuEstimasiTampil = `${y}-${m}-${d}T${h}:${min}`;
                      } else {
                         waktuEstimasiTampil = '-';
                      }
                    }

                    return (
                      <tr key={idx}>
                        <td style={{ fontWeight: 'bold', whiteSpace: 'nowrap', textAlign: 'center' }}>{item.kode_pesanan}</td>
                        <td style={{ maxWidth: '180px', wordBreak: 'break-word', textAlign: 'center' }}>
                          {pelanggan ? (
                            <>
                              <div style={{ fontWeight: 'bold', color: '#0f172a' }}>{pelanggan.nama_pelanggan}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>{pelanggan.nomor_telepon_pelanggan}</div>
                            </>
                          ) : (
                            <div style={{ color: '#64748b' }}>{item.kode_pelanggan}</div>
                          )}
                        </td>
                        
                        <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>
                          {renderWaktuAtasBawah(item.tanggal_pesanan)}
                        </td>
                        
                        <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>
                          {renderWaktuAtasBawah(waktuEstimasiTampil)}
                        </td>
                        
                        <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>
                          <span className={`status-badge ${item.status_pesanan === 'Selesai' ? 'aktif' : 'menunggu'}`}
                            style={{ backgroundColor: item.status_pesanan === 'Selesai' ? '#d1fae5' : '#fef3c7', color: item.status_pesanan === 'Selesai' ? '#059669' : '#d97706' }}>
                            {item.status_pesanan}
                          </span>
                        </td>
                        
                        <td style={{ maxWidth: '180px', wordBreak: 'break-word', textAlign: 'center' }}>
                          Rp {Number(item.total_harga || 0).toLocaleString('id-ID')}
                        </td>
                        
                        <td style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>
                          <span className={`status-badge ${item.status_pembayaran === 'Lunas' ? 'aktif' : 'nonaktif'}`}>
                            {item.status_pembayaran}
                          </span>
                        </td>
                        
                        <td style={{ verticalAlign: 'middle', textAlign: 'center', padding: '10px' }}>
                          <div className="action-buttons" style={{ alignItems: 'center', margin: '0 auto', maxWidth: '60px', gap: '4px' }}>
                            <button onClick={() => handleEditPesanan(item)} className="btn-edit" style={{ padding: '4px 8px', fontSize: '11px', width: '100%' }}>Edit</button>
                            <button onClick={() => handleHapusPesanan(item.kode_pesanan!)} className="btn-delete-item" style={{ padding: '4px 8px', fontSize: '11px', width: '100%' }}>Hapus</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {(isPelangganDropdownOpen || isMenuPelangganOpen) && (
        <div 
          onClick={() => { setIsPelangganDropdownOpen(false); setIsMenuPelangganOpen(false); }} 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }} 
        />
      )}

      {/* POPUP TAMBAH PELANGGAN BARU */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 className="modal-title">Tambah Pelanggan Baru</h2>
            
            <div className="form-group" style={{ marginBottom: '15px' }}>
              <label className="form-label-small">Nama Pelanggan *</label>
              <input type="text" name="nama_pelanggan" value={formPelangganBaru.nama_pelanggan} onChange={handlePelangganInputChange} className="form-input" placeholder="Masukkan nama..." autoFocus />
            </div>
            
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label-small">Nomor Telepon *</label>
              <input type="tel" name="nomor_telepon_pelanggan" value={formPelangganBaru.nomor_telepon_pelanggan} onChange={handlePelangganInputChange} className="form-input" placeholder="08xxxxxxxxxx"/>
            </div>

            <div className="modal-buttons">
              <button type="button" onClick={handleSimpanPelangganBaru} className="btn-nav-save" style={{ flex: 1, padding: '10px', height: 'auto' }}>Simpan</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-nav-cancel" style={{ flex: 1, padding: '10px', height: 'auto' }}>Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pesanan;