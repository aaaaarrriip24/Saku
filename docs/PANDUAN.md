# Saku

Saku adalah aplikasi web keuangan pribadi untuk mencatat pemasukan dan pengeluaran secara manual, memindai struk dan bukti transfer dengan OCR, serta mengimpor mutasi bank. Pantau arus kas lewat grafik bulanan dan ekspor laporan ke Excel atau CSV. Data tersimpan lokal di browser.

Buka Buka.cmd di Windows, gunakan profil browser biasa yang sama dan alamat http://127.0.0.1:4173 setiap kali. Jika menyalin kode tanpa node_modules, pasang Node.js 22 lalu jalankan npm ci. Buka.cmd juga menjalankan server LAN pada 192.168.1.6 jika IP tersedia. Data tiap alamat dan profil browser terpisah. Jalankan node tests/check.cjs saat server aktif untuk uji di Edge dengan profil sementara.

## Pemakaian

- Pilih bulan. Arus kas bersih adalah pemasukan dikurangi pengeluaran bulan terpilih, tanpa saldo awal. Semua nilai dalam rupiah bulat.
- Catat manual untuk tunai. Klik transaksi untuk mengubah atau menghapus.
- Pindai bukti menerima satu gambar per transaksi. Gunakan JPG atau PNG yang jelas. OCR bahasa Inggris dijalankan lokal. Pastikan tanggal, nominal, nama dan arah benar. Jika tidak terbaca, lengkapi manual. Arah awal selalu Keluar dan tanggal awal bisa memakai hari ini atau tanggal 1 bulan pilihan.
- Impor mutasi menerima CSV berjudul kolom di baris pertama. Lihat examples/contoh.csv untuk Desember 2026. Petakan Debit (keluar) dan Kredit (masuk), atau satu kolom nominal dengan tanda minus untuk keluar. Tidak mendukung PDF, XLSX, atau foto mutasi multibaris. Jangan gunakan kolom saldo. Periksa jumlah baris yang dilewati. Impor hanya bulan terpilih.
- Transaksi dengan tanggal, nominal dan arah sama dianggap kemungkinan ganda dan tidak dicentang otomatis pada impor. Cocokkan dengan bukti sebelum menyimpan. Kecualikan transfer antar rekening sendiri dan tarik tunai bila sudah mencatat belanja tunai.
- Data dan foto berada di IndexedDB profil browser tanpa enkripsi tambahan atau login. Menghapus data situs dapat menghapus seluruh catatan. Simpan bukti asli terpisah. Ekspor CSV mencakup seluruh bulan tanpa foto. Impor CSV ditujukan untuk mutasi, kategori dan metode pada ekspor tidak dipulihkan otomatis.

## Sebelum SaaS

1. Uji sampel yang sudah disamarkan dari beberapa bank. Pisahkan parser dan perhitungan dari tampilan serta tambahkan tes regresi untuk format tanggal, debit/kredit dan total.
2. Tambahkan akun sumber dan tujuan, transfer internal berpasangan, pencocokan bukti dengan mutasi, riwayat koreksi serta pencadangan dan pemulihan lengkap.
3. Pindahkan penyimpanan melalui API terautentikasi. Isolasi data per pengguna pada database dan penyimpanan bukti. Uji akses lintas pengguna, enkripsi, retensi, penghapusan data dan pemulihan sebelum membuka pendaftaran.


## Tampilan dan pemindaian
Gunakan Pindai masuk untuk bukti pembayaran yang Anda terima. Pastikan dana tercatat di mutasi sebelum menyimpan. Nominal di bukti QRIS merupakan angka yang dibayar pelanggan. Koreksi jika kredit aktual berbeda. Untuk struk belanja gunakan Pindai bukti. Pada bukti QRIS tanpa arah yang jelas, pilih Masuk atau Keluar.

Ubah tampilan di src/ui.css dan src/index.html. Logika aplikasi berada di src/ dan database/. Jalankan npm run build untuk menghasilkan berkas di dist/ dengan Tailwind dan Plus Jakarta Sans lokal. Uji demo dengan node tests/check-demo.cjs. Uji foto lokal dengan node tests/ocr/check-incoming.cjs dan node tests/ocr/check-receipt.cjs jika berkas contoh tersedia di Downloads.

## Laporan Excel
Pilih Ekspor, tentukan bulan aktif atau seluruh riwayat, lalu Unduh Excel. Laporan mencakup semua transaksi periode tersebut di browser ini, tanpa filter pencarian, grup, atau lampiran. Angka ringkasan merupakan hasil saat ekspor. Setelah mengubah catatan di Saku, ekspor ulang. Grafik menampilkan maksimal delapan grup terbesar tiap jenis. Tabel lengkap diurutkan menurun menurut total dan hanya mencakup grup dengan transaksi. Jika ada nilai seri, ringkasan menampilkan satu grup per posisi.

Untuk mengubah template, jalankan python scripts/excel-template.py dengan XlsxWriter terpasang, lalu npm run build. File src/reports/report-template.xlsx sudah tersedia sehingga penggunaan biasa tidak membutuhkan Python. Jalankan node tests/check-excel.cjs saat server LAN aktif untuk membuat examples/Saku-Contoh.xlsx dari data demo.

## Pelatihan pengenal label struk

Saku menggunakan frekuensi pasangan label dan jenis nilai dari [CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2), Park dkk., NAVER CLOVA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Anotasi diubah menjadi kamus label ternormalisasi dan jumlah kemunculan. Saku memakai kelas total harga, pembayaran tunai dan kembalian. Tesseract tetap menggunakan bobot bawaan. Aplikasi berjalan lokal tanpa mengirim struk pribadi.

Untuk membangun ulang, pasang duckdb di Python lalu jalankan python scripts/ocr/train-cord.py dan npm run build. Skrip membaca kolom anotasi 800 struk latih dan memisahkan 100 struk uji. Label harus muncul minimal dua kali dengan proporsi kelas mayoritas minimal 90%. Sumber pelatihan tidak diperlukan saat memakai aplikasi.

Untuk uji foto, jalankan node scripts/ocr/cord-images.cjs saat server LAN aktif lalu node scripts/ocr/eval-cord.cjs. Berkas uji sementara tersimpan di direktori temp OS. Pembanding lama bersifat opsional di saku-before.js dalam temp. Evaluasi membandingkan angka hasil receiptAmount dengan satu anotasi total_price rupiah bulat per struk. Nominal setelah kembalian bisa berbeda dari total yang tercetak. Uji ini tidak menilai nama toko, metode atau tanggal. Contoh uji yang dilihat saat pengembangan tidak mewakili evaluasi independen.


## Database

IndexedDB versi 2 menggunakan transactions untuk catatan rupiah dan receipts untuk foto serta teks OCR dengan ID transaksi yang sama. Penyimpanan dan penghapusan kedua bagian berlangsung dalam satu transaksi database. Foto dimuat ketika membuka detail. Pembaruan versi 1 berjalan otomatis pada alamat dan profil browser yang sama. Tutup tab lama jika pembaruan tertahan. Jangan hapus data situs. Ekspor Excel dan CSV tidak menyertakan foto.

Kode penyimpanan ada di database/browser.js. Jalankan npm run build sesudah mengubah sumber. Jalankan npm test dengan server lokal aktif dan Node 22.13 atau lebih baru untuk menguji migrasi di profil Edge sementara. database/schema.sql adalah rancangan SQLite untuk pengembangan selanjutnya. Sinkronisasi antarperangkat belum aktif.

## Draf dari teks dan foto

Gunakan **Catat dengan kalimat** untuk satu transaksi. Contoh “Tadi beli kopi 25rb dan roti 15rb di Indomaret pakai QRIS” menghasilkan satu draf Rp40.000. Periksa jumlah, tanggal, kategori, dan metode. Tanpa tanggal, catatan teks memakai hari ini. Coba “Terima gaji 5,5 juta via transfer kemarin” untuk pemasukan. Kalimat rumit dapat membuat nominal kosong atau salah. Rincian barang bisa diedit dan dicari. Teks asli ikut tersimpan di browser setelah konfirmasi.

**Pindai bukti** dan **Pindai masuk** tetap menjalankan OCR lokal. Dalam formulir draf, tombol **Periksa dengan Gemini** tersedia jika server dikonfigurasi. Setiap permintaan perlu persetujuan. Hanya satu foto atau teks yang dikirim melalui server ke Google. Pilih saran per kolom lalu simpan sendiri. Tidak ada penyimpanan otomatis. Demo HTML offline hanya memakai fitur lokal.

### Aktivasi Gemini opsional

1. Simpan GEMINI_API_KEY di variabel lingkungan proses server atau berkas .env di samping server.cjs. Jangan memasukkan kunci ke kode frontend, Git, atau percakapan. Model bawaan gemini-3.1-flash-lite dapat diganti lewat GEMINI_MODEL.
2. Untuk akses LAN, isi juga SAKU_LAN_TOKEN dengan token acak minimal 16 karakter, berbeda dari kunci API. LAN saat ini menggunakan HTTP tanpa enkripsi. Utamakan akses lokal di laptop untuk informasi sensitif. Biarkan token kosong agar AI mati di LAN.
3. Mulai ulang proses server setelah mengganti konfigurasi. Buka aplikasi lewat http://127.0.0.1:4173 dan periksa draf. Jika layanan gagal, lanjutkan dengan mengedit draf lokal. Periksa biaya dan ketentuan layanan sebelum mengirim data ke Google.
4. Jalankan node tests/draft.cjs untuk pengujian dengan respons simulasi. Pengujian ini tidak menggunakan API berbayar.

Kode lokal ada di src/quick-entry.js dan src/ai-review.js. Koneksi penyedia AI berada di scripts/gemini.cjs. Acuan API tersedia di [Google GenerateContent](https://ai.google.dev/api/generate-content).
