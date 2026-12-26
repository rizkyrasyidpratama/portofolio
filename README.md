# 🌐 Website Portofolio Mahasiswa (Live Production)

- **URL Website Live :** https://portofolio-production-e18383b0.up.railway.app
- **Status Hosting :** 🟢 Online & Terenkripsi HTTPS

## 🔑 Kredensial Akun Demo Pengujian Admin (Latihan 8)

- **URL Login Admin :** https://portofolio-production-e18383b0.up.railway.app/admin/login
- **Email Admin :** `admin@demo.com`
- **Kata Sandi :** `password123`

<img src="docs/screenshots/foto-saya.png" alt="Foto Rizky Rasyid Pratama" width="150">

|                 |                      |
| --------------- | -------------------- |
| **Nama**        | Rizky Rasyid Pratama |
| **NPM**         | 24312116             |
| **Mata Kuliah** | Pemrograman Web 2    |
| **Branch**      | `Lat-8_Deployment`   |

## Latihan 5a: RESTful API (GET Endpoints)

<img src="docs/screenshots/foto-saya.png" alt="Foto Rizky Rasyid Pratama" width="150">

|                 |                      |
| --------------- | -------------------- |
| **Nama**        | Rizky Rasyid Pratama |
| **NPM**         | 24312116             |
| **Mata Kuliah** | Pemrograman Web 2    |
| **Branch**      | `Lat-5a_RestAPI_GET` |

API read-only (metode GET) untuk menyajikan data portofolio publik dalam format JSON,
dibangun dengan Laravel dan MySQL. Struktur tabel dan seeder berasal dari Latihan 4b.

## Cara Menjalankan

```sh
composer install
cp .env.example .env        # Windows: copy .env.example .env
php artisan key:generate
# isi DB_* di .env (MySQL), buat database kosong, lalu:
php artisan migrate:fresh --seed
php artisan serve
```

## Daftar Endpoint

Base URL: `http://127.0.0.1:8000`. Semua respons memakai format `status`, `message`, `data`.

| Method | Endpoint                         | Fungsi                                    | Status                          |
| ------ | -------------------------------- | ----------------------------------------- | ------------------------------- |
| GET    | `/api/portfolio/profile`         | Data profil pemilik portofolio            | 200 / 404 jika profil belum ada |
| GET    | `/api/portfolio/skills`          | Daftar skill, diurutkan per kategori      | 200                             |
| GET    | `/api/portfolio/projects`        | Daftar proyek beserta skill-nya           | 200                             |
| GET    | `/api/portfolio/projects/{slug}` | Detail satu proyek berdasarkan slug       | 200 / 404                       |
| GET    | `/api/portfolio/experiences`     | Riwayat pendidikan, organisasi, dan kerja | 200                             |
| GET    | `/api/portfolio/certificates`    | Daftar sertifikat                         | 200                             |

Contoh respons sukses:

```json
{
    "status": "success",
    "message": "Data skill berhasil diambil.",
    "total": 7,
    "data": [
        {
            "id": 1,
            "name": "HTML5",
            "category": "Frontend",
            "level": "Advanced",
            "icon": null
        }
    ]
}
```

## Bukti Pengujian

Seluruh endpoint sudah diuji dan mengembalikan `200 OK`, sedangkan slug yang tidak valid
(`/api/portfolio/projects/slug-palsu`) mengembalikan `404 Not Found`.

## Penjelasan N+1 Query Problem

N+1 Query Problem terjadi ketika aplikasi mengambil N data induk dengan 1 query, lalu mengambil
data relasi tiap induk dengan query terpisah di dalam perulangan, sehingga totalnya 1 + N query.
Pada endpoint `/api/portfolio/projects`, tanpa eager loading, 3 proyek berarti 1 query untuk
proyek ditambah 3 query untuk skill masing-masing, yaitu 4 query. Dengan 100 proyek jadinya 101 query.

Solusinya eager loading: `Project::with('skills')->get()`. Laravel hanya menjalankan 2 query
(satu untuk proyek, satu untuk semua skill terkait) berapa pun jumlah proyeknya. Ini penting
terutama di database cloud, karena setiap query menambah waktu bolak-balik jaringan.

## Perbedaan Routing API: Laravel 10 vs Laravel 11

- **Laravel 10:** `routes/api.php` sudah tersedia sejak instalasi dan otomatis terdaftar lewat
  `RouteServiceProvider`, dengan prefix `/api` dan middleware group `api`.
- **Laravel 11 ke atas:** struktur proyek lebih ramping dan `routes/api.php` tidak dibuat secara
  default. File tersebut diaktifkan dengan `php artisan install:api`, yang juga memasang Laravel
  Sanctum dan mendaftarkan rute API di `bootstrap/app.php`.

Pada proyek ini `php artisan install:api` dijalankan, dan 6 rute terdaftar di bawah `/api/portfolio`.

## Latihan 5b: RESTful API POST & Validasi

Endpoint `POST /api/portfolio/messages` menerima pesan kontak dengan validasi
via `StoreMessageRequest`, sanitasi `strip_tags()`, dan rate limiting `throttle:5,1`.

### Pengujian Postman

**Skenario 1: data tidak valid (HTTP 422)**

![Bukti 1 - Validasi gagal 422](docs/screenshots/bukti-1-422.png)

**Skenario 2: data valid (HTTP 201 Created)**

![Bukti 2 - Berhasil 201](docs/screenshots/bukti-2-201.png)

### Verifikasi database MySQL

Data masuk ke tabel `messages` dengan `is_read = 0`.

![Bukti 3 - Tabel messages](docs/screenshots/bukti-3-database.png)

## Latihan 6: Integrasi Frontend dengan Fetch API

Halaman portofolio memuat skills, proyek, dan sertifikat secara dinamis dari
REST API Laravel menggunakan `fetch()`. Form kontak mengirim `POST` tanpa reload
dengan validasi 422 inline, dan widget GitHub memakai API publik eksternal.

### Menjalankan proyek

    composer install
    cp .env.example .env
    php artisan key:generate
    php artisan migrate --seed
    php artisan serve

### Bukti pengerjaan

**1. Shimmer loading skeleton**

![Skeleton loading](docs/screenshots/lat6-1-skeleton.png)

**2. Validasi 422 inline**

![Validasi 422](docs/screenshots/lat6-2-validasi-422.png)

**3. Respons 201 dan toast sukses**

![Sukses 201](docs/screenshots/lat6-3-sukses-201.png)

## Latihan 7: Admin CRUD & Autentikasi Sanctum

Panel admin untuk mengelola proyek, diamankan dengan Laravel Sanctum (Bearer Token).
Login menerbitkan token yang disimpan di `localStorage`, dan semua rute `/api/admin/*`
berada di balik middleware `auth:sanctum` (tanpa token dijawab 401 JSON).

| Method | Endpoint                   | Akses  | Fungsi                       |
| ------ | -------------------------- | ------ | ---------------------------- |
| POST   | `/api/login`               | Publik | Login, menerbitkan token     |
| POST   | `/api/logout`              | Token  | Mencabut token aktif         |
| GET    | `/api/me`                  | Token  | Data admin yang sedang login |
| GET    | `/api/admin/projects`      | Token  | Daftar proyek                |
| POST   | `/api/admin/projects`      | Token  | Tambah proyek (201)          |
| GET    | `/api/admin/projects/{id}` | Token  | Detail proyek                |
| PUT    | `/api/admin/projects/{id}` | Token  | Ubah proyek                  |
| DELETE | `/api/admin/projects/{id}` | Token  | Hapus proyek                 |

Halaman admin: `/admin/login` dan `/admin/dashboard`. Contoh request ada di
`postman_collection.json` (impor ke Postman).

### Bukti pengerjaan

**1. Login admin dan `admin_token` di Local Storage**

![Login dan token](docs/screenshots/lat7-1-login-token.png)

**2. Dashboard admin dengan tabel proyek**

![Dashboard admin](docs/screenshots/lat7-2-dashboard.png)

**3. Modal konfirmasi hapus**

![Hapus proyek](docs/screenshots/lat7-3-hapus.png)

## Latihan 8: Deployment Cloud Hosting & Hardening

Website portofolio dipublikasikan di **Railway** dari branch `Lat-8_Deployment`, dengan
database **MySQL cloud** di proyek yang sama. Aset CSS dan JS dibangun dengan Vite
(`npm run build`) dan Tailwind CSS 4, bukan lagi CDN.

- **URL live:** https://portofolio-production-e18383b0.up.railway.app
- **Hardening:** `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` dan kredensial
  database hanya disimpan di variabel lingkungan Railway. File `.env` tidak ada di repositori,
  `/.env` menjawab 404, dan `trustProxies` dipasang agar link aset memakai HTTPS.
- **Keamanan dependensi:** `php` dinaikkan ke `^8.4` dan paket diperbarui sampai
  `composer audit` bersih.
- **Skor Lighthouse (Mobile):** Performance 100, Accessibility 100, Best Practices 100, SEO 92.

### Bukti pengerjaan

**1. Website live (HTTPS)**

![Website live](docs/screenshots/lat8-1-website-live-https.png)

**2. Dashboard Railway (status Active dan domain publik)**

![Railway deployments](docs/screenshots/lat8-2-railway-deployments.png)

**3. Akses `/.env` ditolak (404)**

![Env 404](docs/screenshots/lat8-3-env-404.png)

**4. Skor Google Lighthouse (Mobile)**

![Lighthouse](docs/screenshots/lat8-4-lighthouse.png)s
