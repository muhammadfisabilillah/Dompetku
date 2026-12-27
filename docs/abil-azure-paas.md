# Checklist Azure PaaS — Abil (PaaS & Azure Challenge Engineer)

Hanya bagian Abil. VM/NSG/Docker adalah bagian Arya (IaaS) — di portal
sudah terlihat Arya membuat `vm-k3-dompetku` di resource group yang sama.

Pemilik subscription Azure: **Rafi Syeghani** (Owner di level langganan,
akun Telkom University). Akun kating ini dipinjam kelompok karena kredit
Azure for Students kelompok sudah habis, dan yang mengoperasikannya adalah
**Kemas** selaku Cloud Lead — jadi di portal Kemas login sebagai Rafi, dan
screenshot IAM menampilkan nama Rafi, bukan penambahan orang baru.
Abil dan Arya diberi role **Contributor** di level resource group
`rg-k3-dompetku`, jadi Abil bisa membuat App Service Plan, Web App, dan
Flexible Server **di dalam RG itu**, tetapi tidak bisa membuat RG baru,
mengatur IAM/budget alert, atau menghapus subscription — itu wewenang
pemilik langganan yang dioperasikan Kemas.

Placeholder di bawah sudah memakai nama RG asli; nama Web App dan Flexible
Server harus unik global dan nama Web App harus sama persis dengan
`.github/workflows/azure-paas.yml`:

- `<RG>` = `rg-k3-dompetku` (sudah pasti)
- `<APP>` = nama Web App yang kamu buat, mis. `dompetku-paas-k03`
- `<PLAN>` = App Service Plan, mis. `plan-dompetku-k03`
- `<DBSERVER>` = Flexible Server, mis. `dompetku-paas-k03`
- `<REGION>` = `Indonesia Central` (region RG `rg-k3-dompetku`, sama dengan
  VM Arya; subscription Azure for Students, tag RG `project: dompetku`)

## 1. App Service Plan + Web App (Linux, Node 22)

```powershell
az appservice plan create -g <RG> -n <PLAN> --is-linux --sku B1 -l <REGION>
az webapp create -g <RG> -n <APP> -p <PLAN> --runtime "NODE|22-lts"
```

Bukti: halaman Overview Web App (nama, runtime, plan) + Overview plan.

## 2. PostgreSQL Flexible Server + firewall (Tantangan K03)

Buat Flexible Server PostgreSQL 16 (Burstable `Standard_B1ms`, storage 32 GB,
admin user pilihanmu) di region yang sama dengan Web App:

```powershell
az postgres flexible-server create -g <RG> -n <DBSERVER> -l <REGION> `
  --sku-name Standard_B1ms --tier Burstable --version 16 `
  --admin-user dompetkuadmin --admin-password "<PASSWORD_KUAT>" `
  --storage-size 32
az postgres flexible-server db create -g <RG> -s <DBSERVER> -d dompetku
```

Firewall **hanya** untuk layanan Azure (bukan `0.0.0.0–255.255.255.255`):

```powershell
az postgres flexible-server firewall-rule create -g <RG> -n <DBSERVER> `
  --rule-name AllowAzureServices --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
```

Lalu hapus rule IP publik lain bila ada. Cek `require_secure_transport = ON`
di Portal > Flexible Server > Settings > Server parameters (default ON),
itu bukti koneksi wajib TLS. Bukti: halaman Firewall rules (hanya
`AllowAzureServices 0.0.0.0–0.0.0.0`) + server parameter tersebut.

## 3. App settings

```powershell
az webapp config appsettings set -g <RG> -n <APP> --settings `
  DB_HOST=<DBSERVER>.postgres.database.azure.com DB_PORT=5432 `
  DB_USER=dompetkuadmin DB_PASSWORD="<PASSWORD_DB>" DB_NAME=dompetku `
  DB_SSL=true NODE_ENV=production PORT=8000 WEBSITES_PORT=8000
```

`DB_SSL=true` membuat `src/db.js` membuka koneksi TLS ke Flexible Server.
Password tidak boleh tampil di screenshot laporan.

## 4. Deployment Center + GitHub Actions sampai hijau

1. Portal Web App > Deployment Center > source **GitHub**, authorize repo
   `Dompetku`, branch `main`.
2. Ambil publish profile (Get publish profile) → simpan isinya sebagai secret
   repository `AZURE_WEBAPP_PUBLISH_PROFILE`. Sesuaikan secret/path di
   `.github/workflows/azure-paas.yml` dengan nama secret yang dibuat
   Deployment Center, dan `AZURE_WEBAPP_NAME` dengan nama `<APP>` kamu.
3. Push ke `main` / merge PR berisi workflow ini, buka tab **Actions**:
   job `test` (PostgreSQL service + `npm test`) harus hijau, lalu job
   `deploy` hijau. Bukti: screenshot run Actions hijau.

## 5. Migrasi + seeder (sekali, lewat SSH Web App)

Firewall hanya mengizinkan layanan Azure, jadi migrasi dijalankan dari
dalam Web App, bukan laptop:

```powershell
az webapp ssh -g <RG> -n <APP>
```

Di sesi SSH itu:

```bash
cd /home/site/wwwroot
npm run migrate
npm run seed
```

Bukti: output `All migrations applied.` dan `Seed completed.`

## 6. Verifikasi akhir

Buka `https://<APP>.azurewebsites.net/health` → harus
`{"status":"ok","database":"up"}` (200). Bukti lain untuk Abil:
konfigurasi Web App, run GitHub Actions hijau, firewall database,
respons `/health`, dan bukti tantangan K03 (firewall Azure-only +
`require_secure_transport ON` + `DB_SSL=true`).

Selesai bagian Abil: serahkan nama resource ke Kemas (mengoperasikan akun
Owner Rafi) untuk laporan dan penghapusan resource setelah penilaian.
Jangan hapus resource sendiri.
