# Panduan Instalasi — Uang Ku (GAS API + GitHub Pages + PWA)

Arsitektur: **Frontend** di GitHub Pages (folder ini) ⇄ **Backend** Google Apps Script (`Kode.gs`) + Google Sheets/Drive.

## A. Backend (Google Apps Script)

Sudah punya proyek Uang Ku versi lama? Pakai proyek yang sama — data Anda aman.

1. Buka proyek di https://script.google.com.
2. Ganti seluruh isi file `Kode` dengan **Kode.gs** yang baru.
3. (Opsional) Hapus file `Index`, `Stylesheet`, `JavaScript` — tidak dipakai lagi.
4. Pilih fungsi **`setupAppEnvironment`** → ▶ Jalankan → beri izin.
   - Aman diulang; data lama tidak hilang. Fungsi ini menambah kolom PIN di sheet Pengguna.
   - Buka **Execution log**: akan tertulis `🔑 LOGIN ADMIN → Email: … | PIN awal: ******`. **Catat PIN ini**, lalu ubah setelah login.
5. **Deploy → Deployment baru → Aplikasi web**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
   - Klik Deploy → **salin URL `/exec`**.
6. Tes: buka URL `/exec` di browser → harus tampil `{"success":true,"data":{"app":"Uang Ku",...}}`.

> Lupa PIN Admin? Jalankan fungsi `resetPinAdmin` dari editor; PIN baru muncul di Execution log.
> Setiap mengubah Kode.gs: Deploy → Kelola deployment → ✏️ → Versi baru → Deploy (URL tetap sama).

## B. Frontend (GitHub Pages)

1. Ekstrak ZIP ini. Folder hasil ekstraksi (berisi `index.html`) **adalah** folder yang nanti di-`git init`.
2. Buka `js/config.js`, ganti `PASTE_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A.5. Simpan.
3. Ikuti langkah Git/GitHub (dipandu di chat): install Git → buat repo **Public** → `git init` → `git add .` → `git commit` → `git push` → Settings → Pages → branch `main` `/ (root)` → Enforce HTTPS.
4. Situs hidup di `https://USERNAME.github.io/NAMA-REPO/`.

Update nanti: `git add .` → `git commit -m "update"` → `git push`.

## C. Pasang di HP

- **Android (Chrome):** buka URL situs → menu ⋮ → **Pasang aplikasi / Tambahkan ke layar utama** (atau tombol **Pasang di HP** di menu aplikasi).
- **iPhone (Safari):** buka URL → tombol Bagikan → **Tambah ke Layar Utama**.
- Ikon "Uang Ku" muncul di layar utama; tekan lama untuk pintasan **Catat Transaksi**.

## D. Menambah istri

Login Admin → **Pengaturan → Pengguna & Hak Akses → Tambah**: isi email Google istri, nama, dan **PIN awal 6 angka**. Istri membuka URL situs, masuk dengan email + PIN itu, lalu ubah PIN lewat **Ubah PIN**. (Email Google istri juga diberi akses folder Drive agar bisa membuka foto struk.)

## Keamanan singkat
- Repo GitHub publik hanya berisi kode, **tanpa data keuangan**. URL `/exec` publik, tetapi semua data butuh login.
- PIN disimpan sebagai hash bergaram; sesi berlaku 30 hari per perangkat; 5 kali salah PIN → dikunci 15 menit.
- Ganti PIN = semua perangkat lain otomatis keluar.
