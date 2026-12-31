# Catatan situs glowwwshy.com

Situs untuk Glowsh (tema terminal Windows) dan Glowdesk (widget dan dock untuk desktop Windows).
Halaman biasa tanpa proses build: buka `index.html` langsung di browser.

- `en/` berisi halaman bahasa Inggris, dibuat dari halaman Indonesia. Setelah mengubah halaman, tambahkan terjemahannya di `alat/bangun-inggris.py` lalu jalankan `python alat/bangun-inggris.py`. Jangan mengubah isi `en/` langsung.
- `coba/` berisi widget Glowdesk asli yang bisa dicoba di situs. Setelah widget atau gaya di Glowdesk berubah, jalankan `python alat/bangun-coba.py` (folder `glowdesk` ada di sebelah folder ini).
- `unduh/` berisi installer Glowdesk. Setelah versi baru dirilis, ganti juga nomor versi, tautan, dan SHA-256 di `README.md` dan `README.id.md`.
- `README.md` dan `README.id.md` di folder utama adalah halaman depan Glowdesk di GitHub. Gambarnya di `gambar/readme/`.
- `wallpaper/` berisi gambar yang diunduh Glowdesk. Isinya harus sama dengan daftar di dalam aplikasinya; asal dan lisensinya ada di `wallpaper/ASAL.md`.
- Lisensi huruf ada di samping berkas hurufnya.
