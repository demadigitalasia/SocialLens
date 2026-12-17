CREATE TYPE "public"."klaster" AS ENUM('official', 'persona');--> statement-breakpoint
CREATE TYPE "public"."sumber_akun" AS ENUM('google_sheets', 'manual', 'pencarian');--> statement-breakpoint
CREATE TABLE "ai_pemakaian" (
	"id" serial PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"pengguna" text,
	"model" text NOT NULL,
	"token_masuk" integer DEFAULT 0 NOT NULL,
	"token_keluar" integer DEFAULT 0 NOT NULL,
	"token_cache" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "akun" (
	"id" serial PRIMARY KEY NOT NULL,
	"klaster" "klaster" NOT NULL,
	"unit" text NOT NULL,
	"bagian" text DEFAULT '' NOT NULL,
	"platform" text NOT NULL,
	"nama" text NOT NULL,
	"kunci" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"pic" text DEFAULT '' NOT NULL,
	"perlu_konfirmasi" boolean DEFAULT false NOT NULL,
	"dasar_klasifikasi" text DEFAULT '' NOT NULL,
	"keterangan" text DEFAULT '' NOT NULL,
	"tautan" text DEFAULT '' NOT NULL,
	"sumber" "sumber_akun" NOT NULL,
	"di_luar_sheets" boolean DEFAULT false NOT NULL,
	"diubah_manual_pada" timestamp with time zone,
	"dihapus_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit" (
	"id" serial PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"pengguna" text,
	"aksi" text NOT NULL,
	"sasaran" text NOT NULL,
	"rincian" jsonb
);
--> statement-breakpoint
CREATE TABLE "impor" (
	"id" serial PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"pengguna" text,
	"berkas" text NOT NULL,
	"jumlah_baris" integer NOT NULL,
	"hasil" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metrik" (
	"id" serial PRIMARY KEY NOT NULL,
	"akun_id" integer NOT NULL,
	"tanggal" date NOT NULL,
	"pengikut" integer,
	"mengikuti" integer,
	"posting" integer,
	"posting_terakhir" date,
	"posting_30_hari" integer,
	"interaksi_per_posting" double precision,
	"kondisi" text DEFAULT '' NOT NULL,
	"sumber" text DEFAULT 'impor' NOT NULL,
	"diisi_oleh" text
);
--> statement-breakpoint
CREATE TABLE "nama_instansi" (
	"id" serial PRIMARY KEY NOT NULL,
	"unit" text NOT NULL,
	"bagian" text DEFAULT '' NOT NULL,
	"platform" text NOT NULL,
	"akun" text NOT NULL,
	"jumlah" integer DEFAULT 1 NOT NULL,
	"alasan" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "penertiban" (
	"unit" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"akun_ditutup" integer DEFAULT 0 NOT NULL,
	"catatan" text DEFAULT '' NOT NULL,
	"diubah_oleh" text,
	"diubah_pada" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pengaturan" (
	"kunci" text PRIMARY KEY NOT NULL,
	"nilai" text NOT NULL,
	"rahasia" boolean DEFAULT false NOT NULL,
	"empat_akhir" text,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sinkron" (
	"id" serial PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"pengguna" text,
	"baru" integer DEFAULT 0 NOT NULL,
	"berubah" integer DEFAULT 0 NOT NULL,
	"hilang" integer DEFAULT 0 NOT NULL,
	"status" text NOT NULL,
	"salinan" jsonb
);
--> statement-breakpoint
CREATE TABLE "sumber_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"tautan" text NOT NULL,
	"id_spreadsheet" text NOT NULL,
	"pemeriksaan_terakhir" timestamp with time zone,
	"hasil_pemeriksaan" text,
	"jadwal" text,
	"aktif" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "waktu_unggah" (
	"platform" text PRIMARY KEY NOT NULL,
	"matriks" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "metrik" ADD CONSTRAINT "metrik_akun_id_akun_id_fk" FOREIGN KEY ("akun_id") REFERENCES "public"."akun"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "akun_kunci_uq" ON "akun" USING btree ("unit","platform","kunci");--> statement-breakpoint
CREATE INDEX "akun_klaster_idx" ON "akun" USING btree ("klaster","unit");--> statement-breakpoint
CREATE UNIQUE INDEX "metrik_akun_tanggal_uq" ON "metrik" USING btree ("akun_id","tanggal");