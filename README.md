# Saku
Saku adalah aplikasi web keuangan pribadi untuk mencatat pemasukan dan pengeluaran secara manual, memindai struk dan bukti transfer dengan OCR, serta mengimpor mutasi bank. Pantau arus kas lewat grafik bulanan dan ekspor laporan ke Excel atau CSV. Data tersimpan lokal di browser.

[Lihat panduan instalasi, penggunaan, dan database](docs/PANDUAN.md)

## Pengujian OCR

[Laporan akurasi nominal 13 Desember 2026](docs/hasil-ocr.md) · [Data agregat CSV](docs/hasil-ocr.csv)

## Peta kode

Jalankan perintah dari folder utama Saku. Gunakan Node.js 22.13 atau lebih baru dan jalankan `npm ci` pada instalasi pertama. Setelah mengedit sumber, jalankan `npm run build`. Buka `Buka.cmd` di Windows atau jalankan `npm start` untuk akses lokal.

| Lokasi | Fungsi |
| --- | --- |
| [src/index.html](src/index.html), [src/ui.css](src/ui.css) | Struktur halaman dan tampilan Tailwind |
| [src/saku.js](src/saku.js) | Inisialisasi, periode aktif, dan status aplikasi |
| [src/dashboard.js](src/dashboard.js) | Grafik, filter, pencarian, dan daftar transaksi |
| [src/transactions.js](src/transactions.js) | Formulir, validasi, simpan, edit, dan hapus |
| [src/ocr](src/ocr) | Pemindaian, perbaikan foto, klasifikasi toko, dan pembacaan nominal |
| [src/reports](src/reports) | Impor dan ekspor CSV, pembuatan Excel, dan template laporan |
| [database](database) | Penyimpanan IndexedDB dan rancangan SQLite |
| [scripts](scripts) | Build aplikasi, demo offline, dan generator template Excel |
| [scripts/ocr](scripts/ocr) | Pelatihan dan evaluasi label CORD |
| [tests](tests) | Pengujian browser dan database. Uji foto berada di tests/ocr/ |
| [examples](examples) | Contoh mutasi CSV dan laporan Excel |
| [dist](dist) | Hasil build untuk server dan Saku-Demo.html. Perubahan langsung di sini akan tertimpa |
| [server.cjs](server.cjs) | Server HTTP lokal dan LAN |
| [docs](docs) | Panduan penggunaan dan pengembangan |

### Alur pemindaian

1. [scanner.js](src/ocr/scanner.js) menerima foto dan menjalankan Tesseract.
2. [preprocess.js](src/ocr/preprocess.js) memperbaiki kontras dan mencoba membaca ulang bagian yang sulit.
3. [parser.js](src/ocr/parser.js) memilih tanggal dan nominal. [merchant.js](src/ocr/merchant.js) mengenali toko dan grup.
4. Setelah pengguna mengonfirmasi formulir, [browser.js](database/browser.js) menyimpan transaksi dan bukti di IndexedDB.

### Pengujian

Dengan server aktif dan Microsoft Edge terpasang, jalankan `npm test` untuk database dan `node tests/check.cjs` untuk transaksi, impor CSV, dan OCR sintetis. Uji LAN menggunakan alamat di server.cjs. Sebagian uji foto memerlukan struk pribadi di Downloads atau folder contoh struk di luar repositori.
