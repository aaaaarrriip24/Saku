# Hasil uji nominal OCR Saku

**13 Desember 2026** · [Versi yang diuji 3bc04bb](https://github.com/aaaaarrriip24/Saku/commit/3bc04bb9073cd504507c1e33b2b2691be5c9f92b) · [Unduh hasil agregat CSV](hasil-ocr.csv)

Pada 38 foto validasi publik yang bisa dinilai, Saku mengisi **15 nominal dengan tepat (39,5%)**. Lima nominal salah dan 18 kosong. Pengguna masih perlu memeriksa angka sebelum menyimpan transaksi.

## Hasil per kelompok

| Kelompok | Sampel | Dikecualikan | Dinilai | Tepat | Salah | Kosong | Tepat dari yang dinilai |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Foto publik CORD v2, validation | 40 | 2 | 38 | 15 | 5 | 18 | 39,5% |
| Foto pribadi, semua | 9 | 0 | 9 | 8 | 0 | 1 | 88,9% |
| Foto pribadi, hanya struk cetak | 8 | 0 | 8 | 8 | 0 | 0 | 100% |
| Teks anotasi CORD v2, test | 100 | 8 | 92 | 89 | 2 | 1 | 96,7% |

Delapan struk cetak termasuk dalam sembilan foto pribadi. Satu nota tulisan tangan menghasilkan kolom kosong. Foto pribadi pernah digunakan untuk memperbaiki aplikasi sehingga hasilnya hanya menunjukkan bahwa contoh lama masih terbaca. Foto dan rincian transaksinya tidak disertakan.

## Cara membaca angka

- **Ketepatan keseluruhan** menghitung nominal tepat dibagi seluruh sampel yang dinilai. Kolom kosong ikut dihitung sebagai kegagalan.
- **Cakupan pengisian otomatis** pada foto publik mencapai 20 dari 38 foto (52,6%).
- **Ketepatan saat terisi** mencapai 15 dari 20 nominal (75%). Artinya, 5 dari 20 nominal yang muncul perlu dikoreksi.
- **Teks anotasi** menguji pemilihan nominal dari teks yang sudah tersedia. Hasil 96,7% tidak mengukur kemampuan membaca gambar.

## Metode dan batasan

1. Pengujian foto menggunakan Microsoft Edge melalui Playwright. Setiap gambar dimasukkan ke formulir pindai Saku. Nilai awal kolom nominal dibaca sebelum koreksi pengguna. Formulir kemudian ditutup tanpa menyimpan transaksi.
2. Sampel publik memakai 40 baris pertama (indeks 0–39) dari bagian validation [CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2) karya NAVER CLOVA, berlisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Seluruh gambar berhasil diunduh. Pemilihan berurutan ini belum mewakili semua jenis struk.
3. Acuan publik harus memiliki tepat satu anotasi total.total_price yang dapat dinormalisasi menjadi rupiah bulat. Dua foto validasi dan delapan teks uji tidak memenuhi kriteria. Nilai dianggap tepat hanya jika sama persis dengan acuan. Total tercetak dapat berbeda dari pengeluaran aktual, misalnya karena donasi.
4. Pengujian teks memakai bagian test dan fungsi receiptAmount melalui [skrip evaluasi](../scripts/ocr/eval-cord.cjs). Skrip tersebut juga memiliki uji terpisah atas teks OCR tersimpan. Angka foto validasi di atas berasal dari pemindaian langsung di formulir.
5. Pengujian hanya menilai nominal. Tanggal, toko, kategori, metode pembayaran, dan kecepatan pemindaian tidak dinilai.
