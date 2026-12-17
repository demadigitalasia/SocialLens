import { parse } from "csv-parse/sync";
import type { Db } from "../db/ambil";
import { akun, metrik } from "../db/skema";
import { simpanMetrik, validasiMetrik, type NilaiMetrik } from "../metrik";
import { MAKS_BARIS, MAKS_BYTE, type Ringkas } from "./akun-csv";
import { kunciAkun } from "./baca";

const PETA = {
  "Tanggal Cek": "tanggal",
  Pengikut: "pengikut",
  Mengikuti: "mengikuti",
  "Jumlah Posting": "posting",
  "Posting Terakhir": "postingTerakhir",
  "Posting 30 Hari": "posting30Hari",
  "Interaksi per Posting": "interaksiPerPosting",
  Kondisi: "kondisi",
} as const;
export const KOLOM_METRIK = ["Unit", "Platform", "Nama Akun", ...(Object.keys(PETA) as (keyof typeof PETA)[])];

export const TEMPLAT_METRIK = [KOLOM_METRIK.join(","), "SETJEN,Instagram,nama_akun,2026-01-31,1200,,85,2026-01-28,6,14.5,"].join("\r\n") + "\r\n";

type Rencana = { akunId: number; nilai: NilaiMetrik }[];
export type AnalisisMetrik =
  | { galat: string }
  | { jumlah: number; baru: Ringkas[]; berubah: Ringkas[]; sama: number; ditolak: Ringkas[]; rencana: Rencana };

export async function analisisMetrikCsv(isi: Buffer, db: Db): Promise<AnalisisMetrik> {
  if (isi.length > MAKS_BYTE) return { galat: "Berkas lebih dari 5 MB." };
  let baris: Record<string, string>[];
  try {
    baris = parse(isi, { columns: true, skip_empty_lines: true, bom: true, trim: true, relax_column_count: false });
  } catch (e) {
    return { galat: `Berkas CSV tidak terbaca: ${(e as Error).message}` };
  }
  if (!baris.length) return { galat: "Berkas kosong." };
  if (baris.length > MAKS_BARIS) return { galat: `Maksimal ${MAKS_BARIS} baris per berkas.` };
  const hilang = KOLOM_METRIK.filter((k) => !(k in baris[0]));
  if (hilang.length) return { galat: `Kolom tidak ditemukan: ${hilang.join(", ")}. Pakai templat dari halaman ini.` };

  const peta = new Map((await db.select().from(akun)).map((a) => [`${a.unit}|${a.platform}|${a.kunci}`, a]));
  const lama = new Map((await db.select().from(metrik)).map((m) => [`${m.akunId}|${m.tanggal}`, m]));
  const dilihat = new Map<string, number>();
  const h = { jumlah: baris.length, baru: [] as Ringkas[], berubah: [] as Ringkas[], sama: 0, ditolak: [] as Ringkas[], rencana: [] as Rencana };

  baris.forEach((r, i) => {
    const no = i + 2;
    const rg: Ringkas = { baris: no, unit: r.Unit, platform: r.Platform, nama: `${r["Nama Akun"]} (${r["Tanggal Cek"]})` };
    const tolak = (alasan: string) => void h.ditolak.push({ ...rg, alasan });
    const a = peta.get(`${r.Unit}|${r.Platform}|${kunciAkun(r["Nama Akun"], "")}`);
    if (!a) return tolak("Akun tidak ditemukan untuk unit, platform, dan nama itu.");
    if (a.dihapusPada) return tolak("Akun ini terhapus. Pulihkan dulu di Riwayat.");
    const p = validasiMetrik(Object.fromEntries(Object.entries(PETA).map(([k, f]) => [f, r[k] ?? ""])));
    if ("galat" in p) return tolak(p.galat);
    const kunci = `${a.id}|${p.nilai.tanggal}`;
    const sebelum = dilihat.get(kunci);
    if (sebelum) return tolak(`Akun dan tanggal sama dengan baris ${sebelum}.`);
    dilihat.set(kunci, no);

    const m = lama.get(kunci);
    if (!m) h.baru.push(rg);
    else {
      const beda = (Object.keys(p.nilai) as (keyof NilaiMetrik)[]).filter((k) => m[k] !== p.nilai[k]);
      if (!beda.length) return void h.sama++;
      h.berubah.push({ ...rg, kolomBerubah: beda });
    }
    h.rencana.push({ akunId: a.id, nilai: p.nilai });
  });
  return h;
}

/** Semua baris masuk dalam satu transaksi. */
export async function terapkanMetrik(db: Db, rencana: Rencana, oleh: string) {
  await db.transaction(async (tx) => {
    for (const r of rencana) await simpanMetrik(tx, r.akunId, r.nilai, "impor", oleh);
  });
}
