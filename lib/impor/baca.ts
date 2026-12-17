import { parse } from "csv-parse/sync";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { join } from "node:path";

export type BarisAkun = {
  klaster: "official" | "persona";
  unit: string;
  bagian: string;
  platform: string;
  nama: string;
  kunci: string;
  email: string;
  pic: string;
  perluKonfirmasi: boolean;
  dasarKlasifikasi: string;
  keterangan: string;
  tautan: string;
  sumber: "google_sheets" | "pencarian";
  diLuarSheets: boolean;
};

export type BarisMetrik = {
  /** kunci akun: `${unit}|${platform}|${kunci}`; unit kosong = semua unit */
  platform: string;
  unit: string | null;
  kunci: string;
  tanggal: string;
  pengikut: number | null;
  mengikuti: number | null;
  posting: number | null;
  postingTerakhir: string | null;
  posting30Hari: number | null;
  interaksiPerPosting: number | null;
  kondisi: string;
};

export type DataAwal = {
  akun: BarisAkun[];
  metrik: BarisMetrik[];
  penertiban: { unit: string; status: string; akunDitutup: number; catatan: string }[];
  namaInstansi: { unit: string; bagian: string; platform: string; akun: string; jumlah: number; alasan: string }[];
  waktuUnggah: Record<string, number[][]>;
  peringatan: string[];
  /** waktu pengambilan Google Sheets (dari sinkron.json), bila ada */
  diambil: string | null;
  /** isi Sheets saat terakhir diterapkan di versi lokal, pembanding sinkron pertama */
  salinan: Record<string, string>[] | null;
};

/** Sama dengan aturan di alat/sinkron.py: tanpa @, tanpa apostrof depan, huruf kecil. */
export function kunciAkun(nama: string, email: string): string {
  const h = nama.trim().replace(/^['@]+/, "").toLowerCase();
  return h || `email:${email.trim().toLowerCase()}`;
}

type Baris = Record<string, string>;

function csv(jalur: string): Baris[] {
  return parse(readFileSync(jalur), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    relax_column_count: false,
  }) as Baris[];
}

const angka = (s: string | undefined): number | null => {
  const t = (s ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
const tanggal = (s: string | undefined): string | null => {
  const t = (s ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
};

function akun(r: Baris, klaster: BarisAkun["klaster"]): BarisAkun {
  const luar = (r["Sumber"] ?? "").startsWith("Di luar");
  return {
    klaster,
    unit: r["Unit"],
    bagian: r["Bagian"] ?? "",
    platform: r["Platform"],
    nama: r["Nama Akun"],
    kunci: kunciAkun(r["Nama Akun"], r["Email"] ?? ""),
    email: r["Email"] ?? "",
    pic: r["PIC"] ?? "",
    perluKonfirmasi: r["Perlu Konfirmasi"] === "Ya",
    dasarKlasifikasi: r["Dasar Klasifikasi"] ?? "",
    keterangan: r["Keterangan"] ?? "",
    tautan: r["Tautan"] ?? "",
    sumber: luar ? "pencarian" : "google_sheets",
    diLuarSheets: luar,
  };
}

/** Membaca semua CSV dari folder data/ yang dipakai dashboard lokal. */
export function bacaDataAwal(folder: string): DataAwal {
  const p = (...s: string[]) => join(folder, ...s);
  const peringatan: string[] = [];

  const official = csv(p("official", "semua-official.csv")).map((r) => akun(r, "official"));
  const persona = csv(p("dashboard", "nonofficial-akun.csv")).map((r) => akun(r, "persona"));
  const semua = [...official, ...persona];

  const dilihat = new Set<string>();
  for (const a of semua) {
    const k = `${a.unit}|${a.platform}|${a.kunci}`;
    if (dilihat.has(k)) throw new Error(`Akun ganda: ${k}`);
    dilihat.add(k);
  }

  const metrik: BarisMetrik[] = [];
  for (const r of csv(p("dashboard", "metrik.csv"))) {
    const t = tanggal(r["Tanggal Cek"]);
    if (!t) {
      peringatan.push(`metrik.csv: ${r["Platform"]}/${r["Unit"]}/${r["Nama Akun"]} belum pernah diperiksa, dilewati`);
      continue;
    }
    metrik.push({
      platform: r["Platform"],
      unit: r["Unit"],
      kunci: kunciAkun(r["Nama Akun"], ""),
      tanggal: t,
      pengikut: angka(r["Pengikut"]),
      mengikuti: null,
      posting: angka(r["Jumlah Posting"]),
      postingTerakhir: tanggal(r["Posting Terakhir"]),
      posting30Hari: angka(r["Posting 30 Hari"]),
      interaksiPerPosting: angka(r["Interaksi per Posting"]),
      kondisi: r["Kondisi"].trim(),
    });
  }
  for (const r of csv(p("instagram-nonofficial.csv"))) {
    const t = tanggal(r["tanggal_cek"]);
    if (!t) continue;
    metrik.push({
      platform: "Instagram",
      unit: null,
      kunci: kunciAkun(r["akun"], ""),
      tanggal: t,
      pengikut: angka(r["pengikut"]),
      mengikuti: angka(r["mengikuti"]),
      posting: angka(r["posting"]),
      postingTerakhir: null,
      posting30Hari: null,
      interaksiPerPosting: null,
      kondisi: r["status"] === "ok" ? "" : r["status"].trim(),
    });
  }

  return {
    akun: semua,
    metrik,
    penertiban: csv(p("dashboard", "penertiban.csv")).map((r) => ({
      unit: r["Unit"],
      status: r["Status"],
      akunDitutup: angka(r["Akun Ditutup"]) ?? 0,
      catatan: r["Catatan"] ?? "",
    })),
    namaInstansi: csv(p("dashboard", "nama-instansi.csv")).map((r) => ({
      unit: r["Unit"],
      bagian: r["Bagian"] ?? "",
      platform: r["Platform"],
      akun: r["Akun"],
      jumlah: angka(r["Jumlah"]) ?? 1,
      alasan: r["Alasan"] ?? "",
    })),
    waktuUnggah: JSON.parse(readFileSync(p("dashboard", "waktu-unggah.json"), "utf8")),
    peringatan,
    salinan: existsSync(p("sheets-terakhir.csv"))
      ? csv(p("sheets-terakhir.csv")).map((r) => ({
          unit: r["Unit"], platform: r["Platform"], nama: r["Nama Akun"], bagian: r["Bagian"] ?? "", email: r["Email"] ?? "",
          pic: r["PIC"] ?? "", keterangan: r["Keterangan"] ?? "", tautan: r["Tautan"] ?? "",
        }))
      : null,
    diambil: existsSync(p("sinkron.json")) ? (JSON.parse(readFileSync(p("sinkron.json"), "utf8")).diambil ?? null) : null,
  };
}
