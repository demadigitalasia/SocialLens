CREATE TYPE "public"."peran" AS ENUM('admin', 'editor', 'pembaca');--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"nama" text NOT NULL,
	"peran" "peran" DEFAULT 'pembaca' NOT NULL,
	"hash_sandi" text NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"wajib_ganti" boolean DEFAULT false NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pengguna_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "percobaan_masuk" (
	"id" serial PRIMARY KEY NOT NULL,
	"kunci" text NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesi" (
	"id" text PRIMARY KEY NOT NULL,
	"pengguna_id" integer NOT NULL,
	"berakhir" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "percobaan_kunci_idx" ON "percobaan_masuk" USING btree ("kunci","waktu");