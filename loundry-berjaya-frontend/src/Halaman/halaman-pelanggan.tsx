import React, { useState, useEffect } from 'react';
import axios from 'axios';


interface PelangganData {
  kode_pelanggan?: string; 
  nama_pelanggan: string;
  tanggal_registrasi_pelanggan: string;
  email_pelanggan: string;
  nomor_telepon_pelanggan: string;
  alamat_pelanggan: string;
}

const API_URL = 'http://localhost:3000/api/pelanggan';

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const Pelanggan: React.FC = () => {
  const [daftarPelanggan, setDaftarPelanggan] = useState<PelangganData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof PelangganData | null, direction: 'asc' | 'desc' }>({
    key: 'kode_pelanggan',
    direction: 'asc'
  });

  const [isEditing, setIsEditing] = useState(false);
  
  const [formData, setFormData] = useState<PelangganData>({
    nama_pelanggan: '',
    tanggal_registrasi_pelanggan: getTodayDate(),
    email_pelanggan: '',
    nomor_telepon_pelanggan: '',
    alamat_pelanggan: ''
  });

  const fetchPelanggan = async () => {
    try {
      const response = await axios.get(API_URL);
      setDaftarPelanggan(response.data.data || []);
    } catch (error) {
      console.error("Gagal mengambil data:", error);
    }
  };

  useEffect(() => {
    fetchPelanggan();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSimpan = async () => {
    if (!formData.nama_pelanggan || !formData.nomor_telepon_pelanggan) {
      alert('Nama dan Nomor Telepon wajib diisi!');
      return;
    }

    try {
      // 2. PERUBAHAN: Cek menggunakan kode_pelanggan
      if (isEditing && formData.kode_pelanggan) {
        await axios.put(`${API_URL}/${formData.kode_pelanggan}`, formData);
        alert('Data berhasil diperbarui!');
      } else {
        await axios.post(API_URL, formData);
        alert('Data berhasil ditambahkan!');
      }
      handleBatal(); 
      fetchPelanggan();
    } catch (error: any) {
      console.error("Error menyimpan data:", error);
      alert(error.response?.data?.message || 'Gagal menyimpan data.');
    }
  };

  const handleEdit = (pelanggan: PelangganData) => {
    setFormData(pelanggan);
    setIsEditing(true);
  };


  const handleHapus = async (kode?: string) => {
    if (!kode) return;
    const konfirmasi = window.confirm(`Yakin ingin menghapus pelanggan dengan kode ${kode}?`);
    if (konfirmasi) {
      try {
        await axios.delete(`${API_URL}/${kode}`);
        fetchPelanggan(); 
      } catch (error) {
        console.error("Gagal menghapus data:", error);
        alert("Gagal menghapus data!");
      }
    }
  };

  const handleBatal = () => {
    setIsEditing(false);
    setFormData({ 
      nama_pelanggan: '', 
      tanggal_registrasi_pelanggan: getTodayDate(), 
      email_pelanggan: '', 
      nomor_telepon_pelanggan: '', 
      alamat_pelanggan: '' 
    });
  };

  const handleSort = (key: keyof PelangganData) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'; 
    }
    setSortConfig({ key, direction });
  };

  const filteredPelanggan = daftarPelanggan.filter(pelanggan => {
    const search = searchTerm.toLowerCase();
    return (
      (pelanggan.nama_pelanggan?.toLowerCase() || '').includes(search) ||
      (pelanggan.kode_pelanggan?.toLowerCase() || '').includes(search) ||
      (pelanggan.email_pelanggan?.toLowerCase() || '').includes(search) ||
      (pelanggan.nomor_telepon_pelanggan?.toLowerCase() || '').includes(search)
    );
  });

  const sortedPelanggan = [...filteredPelanggan].sort((a, b) => {
    if (!sortConfig.key) return 0;
    const valA = String(a[sortConfig.key] || '').toLowerCase();
    const valB = String(b[sortConfig.key] || '').toLowerCase();

    if (sortConfig.direction === 'asc') {
      return valA.localeCompare(valB);
    } else {
      return valB.localeCompare(valA);
    }
  });

  const getSortIcon = (key: keyof PelangganData) => {
    if (sortConfig.key === key) {
      return sortConfig.direction === 'asc' ? ' 🔼' : ' 🔽';
    }
    return '';
  };

  return (
    <div>
      <div className="page-header">
        <h1>Kelola Pelanggan</h1>
        <p>Kelola data, tambah baru, edit, atau hapus pelanggan terdaftar.</p>
      </div>

      <div className="grid-container">
        
        {/* FORM SECTION */}
        <div className="card">
          <div className="card-title">{isEditing ? 'Edit Data Pelanggan' : 'Tambah Pelanggan Baru'}</div>
          <form>
            {isEditing && (
              <div className="form-group">
                <label>Kode Pelanggan (PK)</label>
                <input type="text" name="kode_pelanggan" value={formData.kode_pelanggan || ''} readOnly className="form-input readonly" />
                <small style={{color: '#64748b', fontSize:'12px'}}>*Kode otomatis oleh sistem</small>
              </div>
            )}
            
            {!isEditing && (
              <div className="info-box">
                ℹ️ Kode Pelanggan akan dibuat secara otomatis oleh sistem saat data disimpan.
              </div>
            )}

            <div className="form-group">
              <label>Nama Pelanggan</label>
              <input type="text" name="nama_pelanggan" value={formData.nama_pelanggan} onChange={handleInputChange} 
              onKeyDown={(e) => {
              if (
                  !/^[a-zA-Z0-9 ]$/.test(e.key) && 
                  !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                  !e.ctrlKey && 
                  !e.metaKey
                  ) {
                    e.preventDefault();
                  }
              }}
              className="form-input" placeholder="Masukkan nama..." />
            </div>
            
            <div className="form-group">
              <label>Tanggal Registrasi</label>
              <input type="date" name="tanggal_registrasi_pelanggan" value={formData.tanggal_registrasi_pelanggan} onChange={handleInputChange} className="form-input readonly" readOnly />
            </div>
            
            <div className="form-group">
              <label>Email Pelanggan</label>
              <input type="email" name="email_pelanggan" value={formData.email_pelanggan} onChange={handleInputChange} className="form-input" placeholder="nama@email.com" />
            </div>
            
            <div className="form-group">
              <label>Nomor Telepon</label>
              <input type="tel" name="nomor_telepon_pelanggan" value={formData.nomor_telepon_pelanggan} onChange={handleInputChange} 
              onKeyDown={(e) => {
                  if (
                    !/^[0-9]$/.test(e.key) && 
                    !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                    !e.ctrlKey && 
                    !e.metaKey
                  ) {
                    e.preventDefault();
                  }
                }}
              className="form-input" placeholder="Contoh: 081234567890" />
            </div>
            
            <div className="form-group">
              <label>Alamat Pelanggan</label>
              <textarea name="alamat_pelanggan" value={formData.alamat_pelanggan} onChange={handleInputChange} className="form-input" rows={3} placeholder="Masukkan alamat lengkap..."></textarea>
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
            Daftar Pelanggan Terdaftar
            <span className="count-badge">{sortedPelanggan.length} Pelanggan</span>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input 
              type="text" 
              placeholder="Cari nama, kode, email, atau telepon pelanggan..." 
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
                  <th className="nowrap" onClick={() => handleSort('kode_pelanggan')}>Kode{getSortIcon('kode_pelanggan')}</th>
                  <th className="nowrap" onClick={() => handleSort('nama_pelanggan')}>Nama{getSortIcon('nama_pelanggan')}</th>
                  <th className="nowrap" onClick={() => handleSort('tanggal_registrasi_pelanggan')}>Tgl Registrasi{getSortIcon('tanggal_registrasi_pelanggan')}</th>
                  <th className="nowrap" onClick={() => handleSort('email_pelanggan')}>Email{getSortIcon('email_pelanggan')}</th>
                  <th className="nowrap" onClick={() => handleSort('nomor_telepon_pelanggan')}>No Telepon{getSortIcon('nomor_telepon_pelanggan')}</th>
                  <th className="nowrap" onClick={() => handleSort('alamat_pelanggan')}>Alamat{getSortIcon('alamat_pelanggan')}</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sortedPelanggan.length === 0 ? (
                  <tr><td colSpan={7} className="empty-data">Data pelanggan tidak ditemukan.</td></tr>
                ) : (
                  sortedPelanggan.map((pelanggan) => (
                    // 4. PERUBAHAN: Gunakan kode_pelanggan sebagai key
                    <tr key={pelanggan.kode_pelanggan}>
                      {/* PERUBAHAN: Semua td dibuat textAlign center */}
                      <td className="cell-nowrap">{pelanggan.kode_pelanggan}</td>
                      <td className="cell-wrap" style={{ fontWeight: 'bold', color: '#0f172a' }}>{pelanggan.nama_pelanggan}</td>
                      <td className="cell-nowrap" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{pelanggan.tanggal_registrasi_pelanggan}</td>
                      <td className="cell-wrap" >{pelanggan.email_pelanggan || '-'}</td>
                      <td className="cell-nowrap" style={{ textAlign: 'center' }}>{pelanggan.nomor_telepon_pelanggan}</td>
                      <td className="cell-wrap">{pelanggan.alamat_pelanggan || '-'}</td>
                      
                      {/* PERUBAHAN: Tombol aksi dibuat kecil, padat, dan rata tengah agar seragam */}
                      <td style={{ verticalAlign: 'middle', textAlign: 'center', padding: '10px' }}>
                        <div className="action-buttons" style={{ margin: '0 auto', maxWidth: '60px' }}>
                          <button onClick={() => handleEdit(pelanggan)} className="btn-edit" style={{ width: '100%', padding: '4px 8px', fontSize: '11px' }}>
                            Edit
                          </button>
                          <button onClick={() => handleHapus(pelanggan.kode_pelanggan)} className="btn-delete-item" style={{ width: '100%', padding: '4px 8px', fontSize: '11px' }}>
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

export default Pelanggan;