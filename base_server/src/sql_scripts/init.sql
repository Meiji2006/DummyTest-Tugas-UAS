CREATE TABLE IF NOT EXISTS test_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO test_logs DEFAULT VALUES;

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    category TEXT,
    description TEXT,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS pelanggan (
    kode_pelanggan TEXT PRIMARY KEY,
    nama_pelanggan TEXT NOT NULL,
    tanggal_registrasi_pelanggan DATE NOT NULL,
    email_pelanggan TEXT,
    nomor_telepon_pelanggan TEXT NOT NULL,
    alamat_pelanggan TEXT
);


CREATE TABLE IF NOT EXISTS layanan (
    kode_layanan TEXT PRIMARY KEY,
    nama_layanan TEXT NOT NULL,
    tanggal_registrasi_layanan DATE NOT NULL,
    status_layanan TEXT NOT NULL,
    estimasi_pengerjaan_hari INTEGER NOT NULL,
    berat_kg REAL NOT NULL,
    harga_layanan INTEGER NOT NULL
);



CREATE TABLE IF NOT EXISTS Pesanan_Header (
    kode_pesanan TEXT PRIMARY KEY,       -- Contoh: TR26000001
    kode_pelanggan TEXT NOT NULL,        -- Menghubungkan ke pelanggan (PL26000001)
    tanggal_pesanan DATETIME NOT NULL,
    estimasi_selesai DATETIME,
    catatan_pesanan TEXT,
    status_pesanan TEXT DEFAULT 'Baru',
    total_berat_kg REAL NOT NULL,        -- REAL karena bisa desimal (contoh: 2.5 kg)
    total_harga INTEGER NOT NULL,        -- INTEGER untuk nominal Rupiah bulat
    status_pembayaran TEXT DEFAULT 'Belum Lunas',
    
    -- Foreign Key: Mengunci agar kode_pelanggan yang dimasukkan benar-benar ada di tabel pelanggan
    FOREIGN KEY (kode_pelanggan) REFERENCES pelanggan(kode_pelanggan)
);

CREATE TABLE IF NOT EXISTS Pesanan_Detail (
    kode_pesanan TEXT NOT NULL,          
    kode_layanan TEXT NOT NULL,          
    qty INTEGER NOT NULL,                
    catatan_pemesanan TEXT,
    subtotal_harga INTEGER NOT NULL,     
    
    -- Composite Primary Key: dua atribut buat jadi kunci utama
    -- buat gini biar nanti cegah dia double layanan yang sama dalam 1 pesanan, 
    --jadi kek ibaratnya klo misal mau edit bukan tambah jenis layanan sama yang baru tapi cuman ubah QTY
    PRIMARY KEY (kode_pesanan, kode_layanan),
    
    -- pake cascade biar dia referensikan kode pesanannnya klo kode pesanannya dihapus semua detailnya dengan kode sama juga ikut terhapus.
    FOREIGN KEY (kode_pesanan) REFERENCES Pesanan_Header(kode_pesanan) ON DELETE CASCADE,
    
    FOREIGN KEY (kode_layanan) REFERENCES layanan(kode_layanan)
);