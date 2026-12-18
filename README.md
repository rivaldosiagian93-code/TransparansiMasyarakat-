# TransparansiMasyarakat

Portal cek dan sanggah bantuan sosial untuk warga desa. Antarmukanya memakai bahasa sehari-hari, responsif, dan nyaman dipakai lewat ponsel. Isi folder ini juga menyediakan canvas pratinjau di Copilot.

## 1. Tujuan dan jenis website

Layanan publik desa untuk mencari informasi penerima bantuan yang namanya disamarkan, mengajukan warga yang membutuhkan, melaporkan dugaan salah sasaran, memeriksa proses laporan, dan melakukan cek kelayakan mandiri. Data contoh disediakan untuk demonstrasi; keputusan bantuan tetap menjadi kewenangan pemerintah.

## 2. Menu dan fitur

- Pencarian penerima menurut nama, jenis bantuan, dusun, atau RT.
- Ringkasan kuota per wilayah dan daftar status bantuan.
- Form tiga langkah untuk usulan atau sanggahan, dengan pilihan alasan, catatan, foto bukti, dan laporan rahasia.
- Kode tiket untuk melihat empat tahap proses laporan.
- Kuis kelayakan empat pertanyaan, tombol pembesar/perkecil tulisan, dan panduan suara Bahasa Indonesia.
- Tombol bantuan yang mengarahkan warga untuk meminta bantuan petugas kantor desa.

## 3. Data Google Sheets

`setupDatabase()` membuat tiga sheet:

| Sheet | Kolom |
|---|---|
| `Penerima` | ID, Nama, Dusun, RT, Jenis Bantuan, Status, Diubah Pada |
| `Wilayah` | Dusun, RT, Kuota, Penerima |
| `Laporan` | Kode Tiket, Jenis, Nama Warga, Dusun, RT, Alasan, Catatan, Nama Pelapor, Rahasia, Foto ID, Status, Dibuat Pada, Diubah Pada |

Baris contoh penerima, wilayah, dan dua tiket ditambahkan hanya jika sheet terkait masih kosong. Perbarui data bantuan dengan mengedit sheet `Penerima` dan `Wilayah`. Nama lengkap hanya tersimpan di spreadsheet; halaman publik hanya menerima nama yang disamarkan. Foto bukti opsional disimpan di folder Google Drive pribadi pemilik aplikasi.

## 4. Akses dan kredensial

- Warga memakai halaman tanpa akun dan tanpa username/password. Nama pelapor tidak diminta; jika warga tidak mencentang laporan rahasia, nama pelapor dapat diisi secara sukarela.
- Siapa saja yang membuka tautan dapat melihat nama tersamarkan dan mengirim laporan. Jangan menaruh data sensitif selain yang dibutuhkan.
- Pemilik Apps Script mengelola data melalui Google Sheets dan Google Drive. Tidak ada akun admin atau sandi bawaan untuk dibagikan.
- Web app dijalankan sebagai pemilik agar warga tidak perlu memberi izin langsung ke spreadsheet. Batasi editor Google Sheets hanya kepada petugas yang berwenang.

## 5. Gaya antarmuka

Tampilan hangat, bersih, responsif, berkontras tinggi, menggunakan Plus Jakarta Sans, ruang lega, kartu membulat, dan tombol besar. A-/A+ mengubah ukuran tulisan langsung. Panduan suara menggunakan Web Speech API jika tersedia di peramban.

## Kode backend (`Code.gs`)

File [Code.gs](./Code.gs) berisi `doGet()`, `setupDatabase()`, fungsi baca data, penyimpanan laporan, pengelolaan foto bukti, dan pemeriksaan tiket. Endpoint publik hanya mengembalikan nama yang disamarkan; tidak ada fungsi web untuk membaca nama lengkap atau mengubah status laporan. Petugas memperbarui status dengan mengedit kolom `Status` di sheet `Laporan`.

## Kode antarmuka (`index.html`)

File [index.html](./index.html) memuat HTML, CSS, Tailwind CDN, dan JavaScript dalam satu file. Jika dibuka melalui Google Apps Script, halaman memakai `google.script.run` dan Google Sheets. Saat dibuka sebagai pratinjau lokal/canvas, halaman memakai data demonstrasi; pengiriman contoh disimpan hanya di perangkat yang sedang dipakai, bukan di database Google.

## Panduan pemasangan dan publikasi gratis

1. Buat Google Sheets baru di Google Drive.
2. Dari spreadsheet tersebut, pilih **Ekstensi → Apps Script**.
3. Ganti isi `Code.gs` dengan kode dari file [Code.gs](./Code.gs), lalu simpan.
4. Di editor Apps Script, pilih fungsi `setupDatabase` dan tekan **Jalankan**. Tinjau dan setujui izin Google Sheets dan Google Drive. Fungsi ini membuat sheet, baris contoh, dan folder bukti pribadi. Kembali ke spreadsheet dan pastikan tab `Penerima`, `Wilayah`, dan `Laporan` sudah ada.
5. Di Apps Script, pilih **+ → HTML**, beri nama file tepat `index`, lalu tempel seluruh isi [index.html](./index.html) dan simpan. Nama file di editor adalah `index`; Apps Script akan menggunakannya sebagai `index.html`.
6. Pilih **Deploy → Deployment baru → Aplikasi web**. Pilih **Jalankan sebagai: Saya** dan **Siapa saja** pada pilihan akses, lalu tekan **Deploy**. Berikan izin yang diminta dan salin URL aplikasi web.
7. Buka URL tersebut dalam jendela pribadi untuk mencoba pencarian, mengirim laporan, menyalin kode tiket, dan mengecek status. Pengguna publik tidak memerlukan sandi. Simpan data sungguhan hanya setelah petugas menyetujui proses dan aturan privasinya.
8. Jika mengubah kode sesudah publikasi, buka **Deploy → Kelola deployment → Edit**, pilih versi baru, lalu terbitkan kembali. URL web app tetap sama untuk deployment yang diperbarui.
9. Jika pengujian menampilkan pesan kesalahan, salin pesan lengkap dan langkah yang memicunya ke Google Gemini untuk dibantu mencari penyebab. Hapus nama warga, nomor telepon, alamat rinci, tautan privat, dan isi laporan nyata sebelum membagikan pesan.

Apps Script dan Google Sheets tersedia tanpa biaya hosting terpisah, tetapi tunduk pada kuota dan ketentuan Google. Aplikasi ini tidak memanggil Gemini API dan tidak menyertakan kunci API. Gemini dapat dipakai secara terpisah untuk membantu penyesuaian kode.

## 6. Menjalankan & Deploy sebagai Aplikasi Vercel

Proyek ini kini mendukung deployment langsung ke **Vercel** sekaligus tetap kompatibel dengan Google Apps Script:

- [vercel.json](./vercel.json), [package.json](./package.json), [manifest.webmanifest](./manifest.webmanifest), dan [icon.svg](./icon.svg) menyiapkan aplikasi web & PWA.
- Folder `api/` menyediakan Vercel Serverless Functions:
  - `GET /api/public-data` ([api/public-data.js](./api/public-data.js))
  - `POST /api/reports` ([api/reports.js](./api/reports.js))
  - `GET /api/ticket` ([api/ticket.js](./api/ticket.js))
- Untuk menjalankan lokal beserta endpoint `/api/*`: jalankan `npm start` (`node server.js`).
- Untuk deploy ke Vercel: hubungkan repositori ini ke dashboard Vercel atau jalankan `npx vercel --prod` (tanpa perlu langkah build tambahan).

## Pratinjau canvas

Canvas `transparansi-masyarakat` menayangkan `index.html` dari workspace pada alamat lokal komputer. Ia bukan tautan internet dan tidak menghubungkan pratinjau lokal ke Sheets; gunakan URL web app hasil deploy untuk penyimpanan online.
