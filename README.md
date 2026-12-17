# SocialLens

Dasbor pemantauan akun media sosial. Dibangun dengan Next.js, PostgreSQL (Drizzle), dan dijalankan lewat Coolify.

Repo ini publik: **tidak boleh berisi data akun, `.env`, kunci API, kata sandi, atau tautan internal.**

## Pengembangan

```bash
pnpm install
cp .env.contoh .env.local
docker compose up -d db
pnpm drizzle-kit migrate
pnpm dev
```

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm lint` / `pnpm typecheck` | Pemeriksaan kode |
| `pnpm test` | Uji. Uji impor penuh jalan bila `DATA_AWAL` menunjuk folder data lokal |
| `pnpm db:generate` | Membuat migrasi dari `lib/db/skema.ts` |
| `pnpm impor-awal <folder data>` | Memasukkan CSV ke database kosong |
