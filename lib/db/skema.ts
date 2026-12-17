import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  doublePrecision,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const klaster = pgEnum("klaster", ["official", "persona"]);
export const sumberAkun = pgEnum("sumber_akun", [
  "google_sheets",
  "manual",
  "pencarian",
]);

/** Semua akun: Official dan Persona dalam satu tabel. */
export const akun = pgTable(
  "akun",
  {
    id: serial("id").primaryKey(),
    klaster: klaster("klaster").notNull(),
    unit: text("unit").notNull(),
    bagian: text("bagian").notNull().default(""),
    platform: text("platform").notNull(),
    nama: text("nama").notNull(),
    /** nama dalam huruf kecil tanpa @, untuk mencocokkan antar sumber */
    kunci: text("kunci").notNull(),
    email: text("email").notNull().default(""),
    pic: text("pic").notNull().default(""),
    perluKonfirmasi: boolean("perlu_konfirmasi").notNull().default(false),
    dasarKlasifikasi: text("dasar_klasifikasi").notNull().default(""),
    keterangan: text("keterangan").notNull().default(""),
    tautan: text("tautan").notNull().default(""),
    sumber: sumberAkun("sumber").notNull(),
    /** Official yang ditemukan lewat pencarian, tidak tercatat di Google Sheets */
    diLuarSheets: boolean("di_luar_sheets").notNull().default(false),
    diubahManualPada: timestamp("diubah_manual_pada", { withTimezone: true }),
    dihapusPada: timestamp("dihapus_pada", { withTimezone: true }),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("akun_kunci_uq").on(t.unit, t.platform, t.kunci),
    index("akun_klaster_idx").on(t.klaster, t.unit),
  ],
);

/** Hasil pemeriksaan per akun per tanggal. */
export const metrik = pgTable(
  "metrik",
  {
    id: serial("id").primaryKey(),
    akunId: integer("akun_id")
      .notNull()
      .references(() => akun.id, { onDelete: "cascade" }),
    tanggal: date("tanggal").notNull(),
    pengikut: integer("pengikut"),
    mengikuti: integer("mengikuti"),
    posting: integer("posting"),
    postingTerakhir: date("posting_terakhir"),
    posting30Hari: integer("posting_30_hari"),
    interaksiPerPosting: doublePrecision("interaksi_per_posting"),
    /** kosong = terbaca; selain itu alasan tidak terbaca */
    kondisi: text("kondisi").notNull().default(""),
    sumber: text("sumber").notNull().default("impor"),
    diisiOleh: text("diisi_oleh"),
  },
  (t) => [uniqueIndex("metrik_akun_tanggal_uq").on(t.akunId, t.tanggal)],
);

export const penertiban = pgTable("penertiban", {
  unit: text("unit").primaryKey(),
  status: text("status").notNull(),
  akunDitutup: integer("akun_ditutup").notNull().default(0),
  catatan: text("catatan").notNull().default(""),
  diubahOleh: text("diubah_oleh"),
  diubahPada: timestamp("diubah_pada", { withTimezone: true }),
});

export const namaInstansi = pgTable("nama_instansi", {
  id: serial("id").primaryKey(),
  unit: text("unit").notNull(),
  bagian: text("bagian").notNull().default(""),
  platform: text("platform").notNull(),
  akun: text("akun").notNull(),
  jumlah: integer("jumlah").notNull().default(1),
  alasan: text("alasan").notNull().default(""),
});

/** Sampel jam unggah: matriks 7 hari x 8 blok jam per platform. */
export const waktuUnggah = pgTable("waktu_unggah", {
  platform: text("platform").primaryKey(),
  matriks: jsonb("matriks").$type<number[][]>().notNull(),
});

export const sumberData = pgTable("sumber_data", {
  id: serial("id").primaryKey(),
  tautan: text("tautan").notNull(),
  idSpreadsheet: text("id_spreadsheet").notNull(),
  pemeriksaanTerakhir: timestamp("pemeriksaan_terakhir", { withTimezone: true }),
  hasilPemeriksaan: text("hasil_pemeriksaan"),
  jadwal: text("jadwal"),
  aktif: boolean("aktif").notNull().default(false),
});

export const pengaturan = pgTable("pengaturan", {
  kunci: text("kunci").primaryKey(),
  nilai: text("nilai").notNull(),
  /** true = nilai terenkripsi (AES-256-GCM); tidak pernah dikirim ke browser */
  rahasia: boolean("rahasia").notNull().default(false),
  empatAkhir: text("empat_akhir"),
  diubahPada: timestamp("diubah_pada", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sinkron = pgTable("sinkron", {
  id: serial("id").primaryKey(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  pengguna: text("pengguna"),
  baru: integer("baru").notNull().default(0),
  berubah: integer("berubah").notNull().default(0),
  hilang: integer("hilang").notNull().default(0),
  status: text("status").notNull(),
  salinan: jsonb("salinan"),
});

export const impor = pgTable("impor", {
  id: serial("id").primaryKey(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  pengguna: text("pengguna"),
  berkas: text("berkas").notNull(),
  jumlahBaris: integer("jumlah_baris").notNull(),
  hasil: text("hasil").notNull(),
});

export const audit = pgTable("audit", {
  id: serial("id").primaryKey(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  pengguna: text("pengguna"),
  aksi: text("aksi").notNull(),
  sasaran: text("sasaran").notNull(),
  rincian: jsonb("rincian"),
});

/** Isi pertanyaan tidak disimpan. */
export const aiPemakaian = pgTable("ai_pemakaian", {
  id: serial("id").primaryKey(),
  waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  pengguna: text("pengguna"),
  model: text("model").notNull(),
  tokenMasuk: integer("token_masuk").notNull().default(0),
  tokenKeluar: integer("token_keluar").notNull().default(0),
  tokenCache: integer("token_cache").notNull().default(0),
});

export const peran = pgEnum("peran", ["admin", "editor", "pembaca"]);

/** Akun pengguna aplikasi. Kata sandi hanya disimpan sebagai hash scrypt. */
export const pengguna = pgTable("pengguna", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  nama: text("nama").notNull(),
  peran: peran("peran").notNull().default("pembaca"),
  hashSandi: text("hash_sandi").notNull(),
  aktif: boolean("aktif").notNull().default(true),
  wajibGanti: boolean("wajib_ganti").notNull().default(false),
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
});

/** id = SHA-256 dari token di cookie; token asli tidak disimpan. */
export const sesi = pgTable("sesi", {
  id: text("id").primaryKey(),
  penggunaId: integer("pengguna_id")
    .notNull()
    .references(() => pengguna.id, { onDelete: "cascade" }),
  berakhir: timestamp("berakhir", { withTimezone: true }).notNull(),
});

/** Percobaan masuk yang gagal, untuk pembatasan per email dan per alamat IP. */
export const percobaanMasuk = pgTable(
  "percobaan_masuk",
  {
    id: serial("id").primaryKey(),
    kunci: text("kunci").notNull(),
    waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("percobaan_kunci_idx").on(t.kunci, t.waktu)],
);
