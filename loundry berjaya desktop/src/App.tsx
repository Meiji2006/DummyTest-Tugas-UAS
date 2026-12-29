import React, { useState } from 'react';
import HalamanPelanggan from './Halaman/halaman-pelanggan';
import HalamanLayanan from './Halaman/halaman-layanan';
import HalamanPesanan from './Halaman/halaman-pesanan';
import './App.css';



const App: React.FC = () => {
  const [halamanAktif, setHalamanAktif] = useState('pelanggan'); // Kita jadikan pelanggan sebagai halaman awal untuk melihat hasil

  const renderKonten = () => {
    if (halamanAktif === 'pelanggan') return <HalamanPelanggan />;
    if (halamanAktif === 'layanan') return <HalamanLayanan />;
    if (halamanAktif === 'pesanan') return <HalamanPesanan />;
    return <div>Silakan pilih menu.</div>;
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigasi Kiri */}
      <nav className="sidebar">
        
        {/* Desain Logo Baru */}
        <div className="sidebar-logo-wrapper">
          <img src="./asset/LogoLoundryberjayayanglebihbagus.png" alt="" width="200" height="200" />
        </div>

        <ul className="sidebar-menu">
          <li>
            <a 
              href="#" 
              className={halamanAktif === 'pelanggan' ? 'active' : ''}
              onClick={(e) => { e.preventDefault(); setHalamanAktif('pelanggan'); }}
            >
              <svg fill="none" stroke="#ffffff" strokeWidth="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              Data Pelanggan
            </a>
          </li>
          <li>
            <a 
              href="#" 
              className={halamanAktif === 'layanan' ? 'active' : ''}
              onClick={(e) => { e.preventDefault(); setHalamanAktif('layanan'); }}
            >
              <svg fill="none" stroke="#ffffff" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              Master Layanan
            </a>
          </li>
          <li>
            <a 
              href="#" 
              className={halamanAktif === 'pesanan' ? 'active' : ''}
              onClick={(e) => { e.preventDefault(); setHalamanAktif('pesanan'); }}
            >
              <svg fill="none" stroke="#ffffff" strokeWidth="2" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              Buat Pesanan
            </a>
          </li>
        </ul>
        

        
        <div style={{ marginTop: '300px', marginRight: '130px', display: 'flex', justifyContent: 'center', paddingBottom: '20px' }}>
          <img src="/asset/elemenMelatiTransparant.png" alt="Melati" style={{ width: '300px', height: 'auto', rotate:'90deg' }} />
        </div>

        <div style={{ position:'absolute', bottom: '-60px', left:'110px', display: 'flex', justifyContent: 'center', paddingBottom: '20px' }}>
          <img src="/asset/elemenMelatiTransparant.png" alt="Melati" style={{ width: '150px', height: 'auto', rotate:'-90deg' }} />
        </div>

        <div style={{ position:'absolute', bottom: '70px', left:'80px', display: 'flex', justifyContent: 'center', paddingBottom: '20px' }}>
          <img src="/asset/elemenMelatiTransparant.png" alt="Melati" style={{ width: '100px', height: 'auto', rotate:'-90deg' }} />
        </div>





      </nav>

      {/* Area Konten Utama Tanpa Header Atas */}
      <div className="main-wrapper">
        <main className="content">
          {renderKonten()}
        </main>
      </div>
    </div>
  );
};

export default App;