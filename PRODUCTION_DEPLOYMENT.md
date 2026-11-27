# SIPKL Backend — Production Deployment Checklist

Panduan dan checklist deployment untuk **SIPKL API (Laravel 13 + Sanctum)** di lingkungan production.

---

## 1. Pre-Deployment & Dependencies

- [ ] Pastikan PHP `>= 8.3` dengan ekstensi: `bcmath`, `ctype`, `fileinfo`, `json`, `mbstring`, `openssl`, `pdo`, `pdo_mysql`/`pdo_pgsql`, `tokenizer`, `xml`, `gd`/`imagick`.
- [ ] Pastikan Composer `>= 2.x` tersedia.
- [ ] Install dependencies tanpa dev packages:
  ```bash
  composer install --no-dev --optimize-autoloader
  ```
- [ ] Pastikan permission direktori `storage/` dan `bootstrap/cache/` dapat ditulis oleh web server / PHP-FPM user (`www-data`):
  ```bash
  chown -R www-data:www-data storage bootstrap/cache
  chmod -R 775 storage bootstrap/cache
  ```

---

## 2. Environment Variables (`.env`)

Salin `.env.example` ke `.env` dan pastikan semua key production terisi:

```bash
cp .env.example .env
php artisan key:generate
```

Checklist variabel wajib:

- [ ] `APP_ENV=production`
- [ ] `APP_DEBUG=false`
- [ ] `APP_KEY` terisi (hasil `php artisan key:generate`)
- [ ] `APP_URL=https://api.domain-anda.com` (HTTPS)
- [ ] `DB_CONNECTION` (`mysql` atau `pgsql`), `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
- [ ] `SANCTUM_STATEFUL_DOMAINS` diisi domain frontend SPA (tanpa skema `https://`, mis. `app.domain-anda.com,admin.domain-anda.com`)
- [ ] `SANCTUM_TOKEN_EXPIRATION=10080` (7 hari dalam menit)
- [ ] `CORS_ALLOWED_ORIGINS` diisi origin frontend production lengkap dengan skema (mis. `https://app.domain-anda.com,https://admin.domain-anda.com`)
- [ ] `QUEUE_CONNECTION=database` (atau `redis` jika tersedia)
- [ ] `FILESYSTEM_DISK=local` (atau `s3` untuk object storage terpusat)
- [ ] `SIPKL_PRIVATE_DISK=local` (atau `s3` — **wajib private**, jangan pernah `public`)
- [ ] `SIPKL_TIMEZONE=Asia/Jakarta` & `SIPKL_ABSENCE_JOB_TIME=23:59`
- [ ] `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`
- [ ] `LOG_CHANNEL=stack`, `LOG_STACK=daily,structured`, `LOG_LEVEL=info`

---

## 3. Database & Migrations

- [ ] Buat database production dan user dengan hak akses minimal (`SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES`).
- [ ] Jalankan migrasi dengan flag `--force`:
  ```bash
  php artisan migrate --force
  ```
- [ ] Verifikasi seluruh migrasi berstatus `Ran`:
  ```bash
  php artisan migrate:status
  ```
- [ ] **Jangan** menjalankan dev/demo seeder (`DatabaseSeeder`) di production agar kredensial default tidak masuk ke database.

---

## 4. Queue Worker (`ProcessDailyAbsence` & Jobs)

Scheduler akan men-dispatch `App\Jobs\ProcessDailyAbsence` ke queue. Pastikan queue worker selalu berjalan di background.

### Opsi A: Supervisor (`/etc/supervisor/conf.d/sipkl-worker.conf`)

```ini
[program:sipkl-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/sipkl-api/artisan queue:work database --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/var/www/sipkl-api/storage/logs/worker.log
stopwaitsecs=3600
```

Aktifkan Supervisor:
```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start sipkl-worker:*
```

### Opsi B: Systemd (`/etc/systemd/system/sipkl-worker.service`)

```ini
[Unit]
Description=SIPKL Laravel Queue Worker
After=network.target

[Service]
User=www-data
Group=www-data
Restart=always
RestartSec=5
ExecStart=/usr/bin/php /var/www/sipkl-api/artisan queue:work database --sleep=3 --tries=3 --max-time=3600

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now sipkl-worker
```

- [ ] Setiap kali deploy kode baru, jalankan `php artisan queue:restart` agar worker memuat kode terbaru.
- [ ] Pantau tabel `failed_jobs` secara berkala (`php artisan queue:failed`).

---

## 5. Scheduler (`cron`)

Job `ProcessDailyAbsence` terdaftar di `routes/console.php` untuk berjalan setiap hari pukul **23:59** (`SIPKL_TIMEZONE`, default `Asia/Jakarta`) bagi seluruh sekolah aktif (`sekolahs.is_active = true`).

- [ ] Tambahkan entry crontab untuk user web server (`crontab -u www-data -e`):
  ```cron
  * * * * * cd /var/www/sipkl-api && php artisan schedule:run >> /dev/null 2>&1
  ```
- [ ] Verifikasi daftar jadwal terbaca dengan benar:
  ```bash
  php artisan schedule:list
  ```
- [ ] Uji eksekusi scheduler secara manual (opsional di staging):
  ```bash
  php artisan schedule:test
  ```

---

## 6. Storage & Private Files

- [ ] Seluruh attachment sensitif (foto absensi, bukti izin, dokumen assessment) disimpan melalui `AttachmentService` pada disk private (`config/sipkl.php` -> `files.private_disk`, default `local` -> `storage/app/private`).
- [ ] Pengunduhan file hanya dilayani melalui `GET /api/files/{attachment}` dengan otorisasi role/ownership + anti-IDOR 404.
- [ ] Jika terdapat aset disk `public`, jalankan:
  ```bash
  php artisan storage:link
  ```
- [ ] Jika menggunakan S3-compatible storage (`FILESYSTEM_DISK=s3` & `SIPKL_PRIVATE_DISK=s3`), pastikan bucket diset **private (Block All Public Access)**.

---

## 7. Optimization & Caching

Jalankan perintah caching setelah `.env` final dan migrasi selesai:

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache
```

Atau sekaligus:
```bash
php artisan optimize
```

> Catatan: Setiap mengubah `.env`, jalankan ulang `php artisan config:cache`.

---

## 8. Security & Sanctum Verification

- [ ] `APP_DEBUG=false` dan HTTPS aktif (reverse proxy Nginx/Caddy dengan TLS valid; header `X-Forwarded-*` diteruskan dengan benar).
- [ ] Tidak ada file `.env`, credential, atau database SQLite yang ikut ter-commit di git.
- [ ] `CORS_ALLOWED_ORIGINS` di `config/cors.php` hanya berisi domain frontend production (bukan `*` atau `localhost`).
- [ ] `SANCTUM_STATEFUL_DOMAINS` sesuai domain SPA; token API expired otomatis setelah `SANCTUM_TOKEN_EXPIRATION` (`10080` menit / 7 hari).
- [ ] Verifikasi **Rate Limiting** di `routes/api.php`:
  - `POST /api/v1/login`: `5/menit`
  - `POST /api/auth/password/activate`: `10/menit`
  - `POST /api/student/attendance/check-in`, `check-out`, `early-leave`, `leave-requests`: `10/menit`
  - `PATCH /api/mentor/attendance/*`, `leave-requests/*/decision`, `early-leave-requests/*/decision`: `10/menit`
  - `PUT/POST /api/teacher/assessments/*`: `10/menit`
  - `GET /api/*/dashboard`, `GET /api/admin/audit-logs`: `20/menit`
  - `GET /api/*/attendance`, `leave-requests`, `teacher/assessments`: `30/menit`
  - `GET /api/files/{attachment}`: `60/menit`
- [ ] Verifikasi **Structured Logging & Correlation ID**:
  - `CorrelationIdMiddleware` membaca/membuat `X-Request-ID`, menyuntikkan `correlation_id` ke `Log::withContext()`, mengembalikan header `X-Request-ID` pada response, dan `AuditService` mencatatnya di `audit_logs.request_id`.
  - Channel `structured` di `config/logging.php` menulis log harian berformat JSON (`JsonFormatter`) ke `storage/logs/sipkl-structured.log`.

---

## 9. Backup & Retention Strategy

- [ ] **Database Backup (Harian):**
  - Jadwalkan dump terenkripsi harian (retensi minimal 30 hari, off-site):
    ```bash
    # Contoh MySQL
    mysqldump --single-transaction --routines --triggers -u "$DB_USERNAME" -p"$DB_PASSWORD" "$DB_DATABASE" | gzip > /backups/db/sipkl_$(date +%F).sql.gz
    ```
- [ ] **Private Attachment Backup (Harian):**
  - Jika memakai disk `local`: sinkronkan `storage/app/private` ke backup storage terenkripsi (mis. `rclone` / `restic` ke object storage off-site).
  - Jika memakai `s3`: aktifkan Bucket Versioning, Server-Side Encryption (SSE), dan Cross-Region/Off-site Replication.
- [ ] **Audit Log Retention:**
  - Tabel `audit_logs` bersifat append-only (`SIPKL_AUDIT_RETENTION_DAYS=365`). Arsipkan log > 365 hari ke cold storage sebelum pruning jika diperlukan.
- [ ] **Uji Restore:** Lakukan simulasi restore database + file attachment ke environment staging minimal 1x per kuartal.

---

## 10. Post-Deployment Smoke Test

- [ ] `GET /up` mengembalikan status `200 OK`.
- [ ] `POST /api/v1/login` mengembalikan token Sanctum dan header `X-Request-ID`.
- [ ] `GET /api/v1/me` dengan Bearer token mengembalikan profil user terautentikasi.
- [ ] `php artisan schedule:list` menampilkan job `process-daily-absence` (`59 23` Asia/Jakarta).
- [ ] Queue worker aktif dan memproses job tanpa error di `storage/logs/laravel.log` maupun `storage/logs/sipkl-structured.log`.
