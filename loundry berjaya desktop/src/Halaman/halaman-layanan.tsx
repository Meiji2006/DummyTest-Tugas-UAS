import React, { useState, useEffect } from 'react';
import axios from 'axios';


interface LayananData {
  kode_layanan?: string; 
  nama_layanan: string;
  tanggal_registrasi_layanan: string;
  status_layanan: string;
  berat_kg: string; 
  harga_layanan: string;
  estimasi_pengerjaan_hari: string; 
}

const API_URL = 'http://localhost:3000/api/layanan';

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const Layanan: React.FC = () => {
  const [daftarLayanan, setDaftarLayanan] = useState<LayananData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof LayananData | null, direction: 'asc' | 'desc' }>({
    key: 'kode_layanan',
    direction: 'asc'
  });

  const [isEditing, setIsEditing] = useState(false);
  
  const [formData, setFormData] = useState<LayananData>({
    nama_layanan: '',
    tanggal_registrasi_layanan: getTodayDate(),
    status_layanan: 'Aktif',
    berat_kg: '', 
    harga_layanan: '',
    estimasi_pengerjaan_hari: '1' 
  });

  const fetchLayanan = async () => {
    try {
      const response = await axios.get(API_URL);
      setDaftarLayanan(response.data.data || []);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    }
  };

  useEffect(() => {
    fetchLayanan();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSimpan = async () => {
    // Validasi kosong diperbaiki agar angka 0 tetap bisa diproses
    if (!formData.nama_layanan || formData.harga_layanan === '' || formData.berat_kg === '' || formData.estimasi_pengerjaan_hari === '') {
      alert('Nama Layanan, Berat, Harga, dan Estimasi Waktu wajib diisi!');
      return;
    }

    // PERBAIKAN: Konversi tipe data String dari input UI menjadi Number (Float/Int) 
    // agar lolos validasi database SQLite backend
    const payload = {
      ...formData,
      berat_kg: parseFloat(formData.berat_kg.toString()),
      harga_layanan: parseInt(formData.harga_layanan.toString()),
      estimasi_pengerjaan_hari: parseInt(formData.estimasi_pengerjaan_hari.toString())
    };

    try {
      // Cek menggunakan kode_layanan untuk Update, kirimkan "payload" bukan "formData"
      if (isEditing && formData.kode_layanan) {
        await axios.put(`${API_URL}/${formData.kode_layanan}`, payload);
        alert('Data berhasil diperbarui!');
      } else {
        await axios.post(API_URL, payload);
        alert('Data berhasil ditambahkan!');
      }
      handleBatal(); 
      fetchLayanan();
    } catch (error: any) {
      console.error("Error menyimpan data:", error);
      alert(error.response?.data?.message || 'Gagal menyimpan data.');
    }
  };

  const handleEdit = (layanan: LayananData) => {
    setFormData(layanan);
    setIsEditing(true);
  };

  // Parameter id dihapus, langsung menggunakan kode
  const handleHapus = async (kode?: string) => {
    if (!kode) return;
    const konfirmasi = window.confirm(`Yakin ingin menghapus layanan dengan kode ${kode}?`);
    if (konfirmasi) {
      try {
        await axios.delete(`${API_URL}/${kode}`);
        fetchLayanan();
      } catch (error) {
        console.error("Gagal menghapus data:", error);
        alert("Gagal menghapus data!");
      }
    }
  };

  const handleBatal = () => {
    setIsEditing(false);
    setFormData({ 
      nama_layanan: '', 
      tanggal_registrasi_layanan: getTodayDate(), 
      status_layanan: 'Aktif', 
      berat_kg: '', 
      harga_layanan: '',
      estimasi_pengerjaan_hari: '' 
    });
  };

  const handleSort = (key: keyof LayananData) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'; 
    }
    setSortConfig({ key, direction });
  };

  const filteredLayanan = daftarLayanan.filter(layanan => {
    const search = searchTerm.toLowerCase();
    return (
      (layanan.nama_layanan?.toLowerCase() || '').includes(search) ||
      (layanan.kode_layanan?.toLowerCase() || '').includes(search) ||
      (layanan.status_layanan?.toLowerCase() || '').includes(search) ||
      (layanan.estimasi_pengerjaan_hari?.toString().toLowerCase() || '').includes(search) 
    );
  });

  const sortedLayanan = [...filteredLayanan].sort((a, b) => {
    if (!sortConfig.key) return 0;
    
    const valA = String(a[sortConfig.key] || '').toLowerCase();
    const valB = String(b[sortConfig.key] || '').toLowerCase();

    if (sortConfig.key === 'kode_layanan') {
        if (sortConfig.direction === 'asc') {
            return valA.localeCompare(valB);
        } else {
            return valB.localeCompare(valA);
        }
    }

    if (sortConfig.key === 'berat_kg' || sortConfig.key === 'harga_layanan' || sortConfig.key === 'estimasi_pengerjaan_hari') {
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

  const getSortIcon = (key: keyof LayananData) => {
    if (sortConfig.key === key) {
      return sortConfig.direction === 'asc' ? ' 🔼' : ' 🔽';
    }
    return '';
  };

  return (
    <div>
      <div className="page-header">
        <h1 style={{ fontSize: '40px', fontWeight: 'bold' }}>Master Layanan</h1>
        <p>Kelola data, tambah baru, edit, atau hapus master layanan laundry.</p>
      </div>

      <div className="grid-container">
        
        {/* FORM SECTION */}
        <div className="card">
          <div className="card-title">{isEditing ? 'Edit Layanan' : 'Tambah Layanan Baru'}</div>
          <form>
            {isEditing && (
              <div className="form-group">
                <label>Kode Layanan (PK)</label>
                <input type="text" name="kode_layanan" value={formData.kode_layanan || ''} readOnly className="form-input readonly" />
                <small style={{color: '#64748b', fontSize:'12px'}}>*Kode otomatis oleh sistem</small>
              </div>
            )}
            
            {!isEditing && (
              <div className="info-box">
                ℹ️ Kode Layanan akan dibuat secara otomatis oleh sistem saat data disimpan.
              </div>
            )}

            <div className="form-group">
              <label>Nama Layanan</label>
              <input type="text" name="nama_layanan" value={formData.nama_layanan} onChange={handleInputChange} 
              onKeyDown={(e) => {
                if (!/^[a-zA-Z0-9 ]$/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
                  e.preventDefault();
                }
              }}
              className="form-input" placeholder="Misal: Cuci Kering Setrika" />
            </div>
            
            <div className="form-group">
              <label>Tanggal Registrasi</label>
              <input type="date" name="tanggal_registrasi_layanan" value={formData.tanggal_registrasi_layanan} onChange={handleInputChange} className="form-input readonly" readOnly />
            </div>
            
            <div className="form-group">
              <label>Status Layanan</label>
              <select name="status_layanan" value={formData.status_layanan} onChange={handleInputChange} className="form-input">
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Berat (kg)</label>
              <input type="number" name="berat_kg" value={formData.berat_kg} onChange={handleInputChange} 
              onKeyDown={(e) => {
                  if (!/^[0-9]$/.test(e.key) && e.key !== '.' && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                  }
                }}
              className="form-input" placeholder="Misal: 1" min="0" step="0.1"/>
            </div>
            
            <div className="form-group">
              <label>Harga Layanan (Rp)</label>
              <input type="number" name="harga_layanan" value={formData.harga_layanan} onChange={handleInputChange} 
              onKeyDown={(e) => {
                  if (!/^[0-9]$/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                  }
                }}
              className="form-input" placeholder="Misal: 15000" min="0" step="1000"/>
            </div>
            
            <div className="form-group">
              <label>Estimasi Waktu Pengerjaan (hari) </label>
              <input type="number" name="estimasi_pengerjaan_hari" value={formData.estimasi_pengerjaan_hari} onChange={handleInputChange} 
                onKeyDown={(e) => {
                  if (!/^[0-9]$/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                  }
                }}
                className="form-input" min="1" placeholder="Misal: 2" />
            </div>

            <button type="button" onClick={handleSimpan} className={`btn-submit ${isEditing ? 'edit' : 'tambah'}`}>
              {isEditing ? 'Perbarui Data' : 'Simpan Data'}
            </button>
            
            {isEditing && (
              <button type="button" onClick={handleBatal} className="btn-cancel">
                Batal Edit
              </button>
            )}
          </form>
        </div>

        {/* TABLE SECTION */}
        <div className="card">
          <div className="card-title">
            Daftar Layanan Tersedia
            <span className="count-badge">{sortedLayanan.length} Layanan</span>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input 
              type="text" 
              placeholder="Cari nama, kode, atau status layanan..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ backgroundColor: '#f8fafc' }}
            />
          </div>
          
          <div className="table-scroll-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  {/* PERUBAHAN: Semua th dibuat textAlign center */}
                  <th className="nowrap" onClick={() => handleSort('kode_layanan')}>Kode{getSortIcon('kode_layanan')}</th>
                  <th className="nowrap" onClick={() => handleSort('nama_layanan')}>Nama Layanan{getSortIcon('nama_layanan')}</th>
                  <th className="nowrap" onClick={() => handleSort('tanggal_registrasi_layanan')}>Tgl Registrasi{getSortIcon('tanggal_registrasi_layanan')}</th>
                  <th className="nowrap" onClick={() => handleSort('status_layanan')}>Status{getSortIcon('status_layanan')}</th>
                  <th className="nowrap" onClick={() => handleSort('estimasi_pengerjaan_hari')}>Estimasi{getSortIcon('estimasi_pengerjaan_hari')}</th> 
                  <th className="nowrap" onClick={() => handleSort('berat_kg')}>Berat (kg){getSortIcon('berat_kg')}</th>
                  <th className="nowrapL" onClick={() => handleSort('harga_layanan')}>Harga (Rp){getSortIcon('harga_layanan')}</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sortedLayanan.length === 0 ? (
                  <tr><td colSpan={8} className="empty-data">Data layanan tidak ditemukan.</td></tr>
                ) : (
                  sortedLayanan.map((layanan) => (
                    // Gunakan kode_layanan sebagai key
                    <tr key={layanan.kode_layanan}>
                      {/* PERUBAHAN: Semua td dibuat textAlign center */}
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{layanan.kode_layanan}</td>
                      <td className="cell-wrap" style={{ fontWeight: 'bold', color: '#0f172a' }}>{layanan.nama_layanan}</td>
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{layanan.tanggal_registrasi_layanan}</td>
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span className={`status-badge ${layanan.status_layanan === 'Aktif' ? 'aktif' : 'nonaktif'}`}>
                          {layanan.status_layanan}
                        </span>
                      </td>
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{layanan.estimasi_pengerjaan_hari ? `${layanan.estimasi_pengerjaan_hari} Hari` : '-'}</td> 
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{layanan.berat_kg}</td>
                      <td className="cell-wrap">Rp {Number(layanan.harga_layanan).toLocaleString('id-ID')}</td>
                      
                      {/* PERUBAHAN: Tombol aksi dibuat kecil, padat, dan rata tengah agar seragam dengan tabel Pesanan */}
                      <td style={{ verticalAlign: 'middle', textAlign: 'center', padding: '10px' }}>
                        <div className="action-buttons" style={{ margin: '0 auto', maxWidth: '60px' }}>
                          <button onClick={() => handleEdit(layanan)} className="btn-edit" style={{ width: '100%', padding: '4px 8px', fontSize: '11px' }}>
                            Edit
                          </button>
                          <button onClick={() => handleHapus(layanan.kode_layanan)} className="btn-delete-item" style={{ width: '100%', padding: '4px 8px', fontSize: '11px' }}>
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layanan;