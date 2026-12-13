# Referensi pencatatan belanja untuk Saku

Kajian 13 Desember 2026 atas [workflow n8n milik ridwaanhall](https://github.com/ridwaanhall/n8n-pendataan-shopping/blob/1558c14d22938b6686a21221b188a73b498d0ba2/pendataan_shopping.json). Kajian ini berdasarkan pembacaan konfigurasi. Workflow tidak dijalankan dan akurasi Gemini belum diukur.

## Alur yang dipelajari

Workflow membagi pesan Telegram menjadi foto, teks belanja, dan permintaan laporan. Gemini mengekstrak informasi belanja. Hasil dipisahkan menurut label teks dan ditambahkan ke Google Sheets. Tanggal struk dan waktu pencatatan disimpan terpisah. Jalur laporan membaca riwayat untuk merangkum pengeluaran per periode.

## Prioritas untuk Saku

| Prioritas | Usulan | Kriteria keberhasilan |
| --- | --- | --- |
| 1 | Buat satu format draf untuk pemindai lokal dan pembaca tambahan. Sertakan nominal, tanggal, toko, jenis, metode, grup, daftar barang bila tersedia, dan alasan jika perlu diperiksa. | Nilai yang tidak terbaca tetap kosong. Konfirmasi melalui formulir sebelum penyimpanan. |
| 2 | Bandingkan total tercetak, tunai dikurangi kembalian, serta rincian belanja setelah diskon, pajak, pembulatan dan donasi bila tersedia. | Konflik ditampilkan bersama perhitungannya. Barang tidak dicatat lagi sebagai transaksi terpisah. |
| 3 | Uji pembaca gambar tambahan hanya untuk hasil kosong atau bertentangan. | Bandingkan ketepatan, kesalahan, hasil kosong, waktu dan biaya pada foto yang sama. Pengiriman foto ke luar perangkat memerlukan persetujuan. |
| 4 | Sediakan masukan teks singkat dan rentang laporan hari ini, tujuh hari terakhir, serta bulan berjalan. | Teks menghasilkan draf yang bisa dikoreksi. Laporan memakai tanggal transaksi dan perhitungan dari database. |

## Hal yang perlu dijaga

- Prompt foto referensi memakai tanggal cadangan tetap. Di Saku, tanggal yang tidak terlihat harus diminta dari pengguna agar transaksi masuk bulan yang benar. Bedakan kolom date dan createdAt di [penyimpanan browser](../database/browser.js).
- Hasil model berupa teks bebas dengan label tetap rentan berubah format. Validasi nilai sebelum meneruskannya ke [formulir transaksi](../src/transactions.js). Jangan menimpa hasil yang sudah dikoreksi pengguna.
- Pisahkan pembelian lewat QRIS dari bukti transfer masuk. Nama penyedia pembayaran belum menentukan arah transaksi.
- Jika mempertimbangkan Telegram, gunakan resolusi terbaik yang tersedia. Workflow referensi memilih elemen foto keempat, yang belum tentu tersedia.
- Untuk perbandingan OCR, gunakan [hasil uji foto Saku](hasil-ocr.md) dan laporkan hasil teks bersih secara terpisah. Siapkan juga sampel baru yang belum dipakai menyetel aturan.
