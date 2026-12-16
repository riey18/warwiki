# Warwiki: panduan memasang website

Paket ini berisi website Anda yang bisa dibuka siapa saja, dengan bagian **War news** yang diperbarui otomatis setiap hari dari RSS.

## Isi paket

| File / folder | Fungsi |
|---|---|
| `index.html` | Halaman website (semua menu, galeri, dan animasi) |
| `assets/` | Video latar, logo, dan foto |
| `news.json` | Berita terbaru. File ini diisi otomatis, jangan diedit manual |
| `scripts/update-news.mjs` | Skrip yang mengambil berita dari RSS |
| `.github/workflows/update-news.yml` | Jadwal harian di GitHub (setiap hari 08:00 WIB) |

## Cara memasang (gratis, memakai GitHub Pages)

**1. Buat repositori**
- Daftar atau masuk di github.com.
- Klik **New repository**, beri nama (misalnya `warwiki`), pilih **Public**, lalu **Create repository**.

**2. Unggah file**
- Ekstrak file zip ini.
- Di halaman repositori klik **Add file → Upload files**, lalu seret **semua isi folder `warwiki-site`** (bukan foldernya) dan klik **Commit changes**.
- Folder `.github` itu tersembunyi dan kadang tidak ikut terunggah. Pastikan folder tersebut muncul di daftar file repositori. Kalau belum ada, klik **Add file → Create new file**, ketik nama `.github/workflows/update-news.yml`, tempel isi file `update-news.yml` dari paket ini, lalu commit.

**3. Aktifkan website**
- Buka **Settings → Pages**.
- Pada **Build and deployment**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
- Tunggu 1 sampai 2 menit. Alamatnya: `https://NAMA-GITHUB-ANDA.github.io/warwiki/`

**4. Izinkan pembaruan otomatis**
- Buka **Settings → Actions → General**.
- Pada **Workflow permissions** pilih **Read and write permissions**, lalu **Save**.

**5. Jalankan pembaruan pertama**
- Buka tab **Actions**, pilih **Update war news** di kiri, klik **Run workflow**.
- Setelah selesai (tanda centang hijau, sekitar 1 menit), file `news.json` terisi dan website menampilkan judul berita terbaru. Sebelum itu, website menampilkan kartu cadangan per 15 Desember 2026.
- Mulai saat itu pembaruan berjalan sendiri setiap hari.

## Cara kerjanya

Setiap hari GitHub menjalankan `update-news.mjs`. Skrip membaca feed RSS beberapa media, menyaring berita yang berkaitan dengan perang dan konflik, mengelompokkannya per wilayah, lalu menyimpan hasilnya ke `news.json`. Website membaca file itu dan menampilkannya sebagai kartu. Setiap kartu berisi judul dan tautan ke artikel aslinya, jadi pembaca membaca beritanya di situs media tersebut.

## Mengubah pengaturan

Buka `scripts/update-news.mjs`, bagian paling atas:
- `FEEDS`: daftar sumber RSS. Tambah atau hapus sesuai selera.
- `MAX_TOTAL`, `MAX_PER_SOURCE`, `MAX_AGE_DAYS`: jumlah kartu, batas per media, dan usia maksimal berita.
- `CORE` dan `SOFT`: kata kunci penyaring berita perang. Tambahkan kata kalau ada berita yang terlewat, atau kurangi kalau ada berita yang tidak relevan ikut masuk.

Jadwal ada di `.github/workflows/update-news.yml` pada baris `cron`. Waktunya dalam UTC. Contoh dua kali sehari: `"0 1,13 * * *"`.

## Mencoba di komputer sendiri (opsional)

Butuh Node.js 20 atau lebih baru:

    node scripts/update-news.mjs

Skrip mencetak sumber mana yang berhasil dan gagal, lalu memperbarui `news.json`.

## Hal yang perlu diperhatikan

- **Alamat RSS belum saya uji langsung** karena dari lingkungan saya situs berita tidak bisa dijangkau. Alamat yang dipakai adalah alamat feed yang umum dikenal, tetapi media bisa mengubahnya. Kalau satu feed gagal, yang lain tetap berjalan. Lihat hasilnya di tab **Actions** (tanda GAGAL atau OK per sumber) dan ganti alamat yang bermasalah.
- Kalau semua feed gagal atau berita terlalu sedikit, `news.json` tidak diubah dan website tetap menampilkan berita sebelumnya.
- GitHub dapat menghentikan jadwal otomatis pada repositori yang lama tidak ada aktivitas. Kalau pembaruan berhenti, buka tab **Actions** dan aktifkan kembali workflow-nya.
- Tautan TikTok, YouTube, dan Instagram di footer masih mengarah ke halaman utama masing-masing. Ganti dengan alamat akun Anda di `index.html` (cari `tiktok.com`, `youtube.com`, `instagram.com`).
- Judul tab browser saat ini "Rieyfarrel– Landing Page". Ubah di baris `<title>` pada `index.html` kalau perlu.
- Pastikan Anda berhak memakai semua foto dan video di folder `assets` sebelum website dipublikasikan.

## Alternatif hosting

Netlify dan Cloudflare Pages juga gratis. Hubungkan repositori GitHub tadi, kosongkan perintah build, dan isi folder publikasi dengan `/`. Setiap kali `news.json` berubah, website otomatis diperbarui.
