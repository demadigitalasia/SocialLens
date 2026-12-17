import { parse } from "csv-parse/sync";
import { and, eq } from "drizzle-orm";
import { validasiAkun, type NilaiAkunDb } from "../akun-validasi";
import type { Db } from "../db/ambil";
import { akun } from "../db/skema";

export const MAKS_BYTE = 5 * 1024 * 1024;
export const MAKS_BARIS = 5000;
export const KOLOM = ["Klaster", "Unit", "Bagian", "Platform", "Nama Akun", "Tautan", "Email", "PIC", "Perlu Konfirmasi", "Dasar Klasifikasi", "Keterangan"] as const;
const PETA: Record<(typeof KOLOM)[number], string> = {
  Klaster: "klaster",
  Unit: "unit",
  Bagian: "bagian",
  Platform: "platform",
  "Nama Akun": "nama",
  Tautan: "tautan",
  Email: "email",
  PIC: "pic",
  "Perlu Konfirmasi": "perluKonfirmasi",
  "Dasar Klasifikasi": "dasarKlasifikasi",
  Keterangan: "keterangan",
};

/** Templat berisi satu baris contoh; baris itu harus dihapus sebelum diunggah. */
export const TEMPLAT = [KOLOM.join(","), "persona,SETJEN,Biro Umum,Instagram,nama_akun,https://www.instagram.com/nama_akun/,,Nama PIC,Tidak,Nama mengandung instansi,Contoh: hapus baris ini"].join("\r\n") + "\r\n";

export type Ringkas = { baris: number; unit: string; platform: string; nama: string; alasan?: string; kolomBerubah?: string[] };
export type Analisis =
  | { galat: string }
  | {
      jumlah: number;
      baru: Ringkas[];
      berubah: Ringkas[];
      sama: number;
      ditolak: Ringkas[];
      /** nilai siap terapkan, dibuang dari hasil ke browser */
      rencana: { baru: NilaiAkunDb[]; berubah: { id: number; nilai: NilaiAkunDb }[] };
    };

export async function analisisCsv(isi: Buffer, db: Db): Promise<Analisis> {
  if (isi.length > MAKS_BYTE) return { galat: "Berkas lebih dari 5 MB." };
  let baris: Record<string, string>[];
  try {
    baris = parse(isi, { columns: true, skip_empty_lines: true, bom: true, trim: true, relax_column_count: false });
  } catch (e) {
    return { galat: `Berkas CSV tidak terbaca: ${(e as Error).message}` };
  }
  if (!baris.length) return { galat: "Berkas kosong." };
  if (baris.length > MAKS_BARIS) return { galat: `Maksimal ${MAKS_BARIS} baris per berkas.` };
  const ada = Object.keys(baris[0]);
  const hilang = KOLOM.filter((k) => !ada.includes(k));
  if (hilang.length) return { galat: `Kolom tidak ditemukan: ${hilang.join(", ")}. Pakai templat dari halaman ini.` };

  const lama = await db.select().from(akun);
  const indeks = new Map(lama.map((a) => [`${a.unit}|${a.platform}|${a.kunci}`, a]));
  const dilihat = new Map<string, number>();
  const hasil = { jumlah: baris.length, baru: [] as Ringkas[], berubah: [] as Ringkas[], sama: 0, ditolak: [] as Ringkas[], rencana: { baru: [] as NilaiAkunDb[], berubah: [] as { id: number; nilai: NilaiAkunDb }[] } };

  baris.forEach((r, i) => {
    const no = i + 2; // baris 1 adalah judul kolom
    const mentah = Object.fromEntries(KOLOM.map((k) => [PETA[k], r[k] ?? ""]));
    const p = validasiAkun(mentah);
    const rg = (nilai: Partial<NilaiAkunDb>): Ringkas => ({ baris: no, unit: String(nilai.unit ?? mentah.unit), platform: String(nilai.platform ?? mentah.platform), nama: String(nilai.nama || nilai.email || mentah.nama || mentah.email) });
    if ("galat" in p) return void hasil.ditolak.push({ ...rg({}), alasan: p.galat });
    const v = p.nilai;
    const kunci = `${v.unit}|${v.platform}|${v.kunci}`;
    const sebelum = dilihat.get(kunci);
    if (sebelum) return void hasil.ditolak.push({ ...rg(v), alasan: `Sama dengan baris ${sebelum} di berkas ini.` });
    dilihat.set(kunci, no);
    const a = indeks.get(kunci);
    if (a?.dihapusPada) return void hasil.ditolak.push({ ...rg(v), alasan: "Akun ini terhapus. Pulihkan dulu di Riwayat." });
    if (!a) {
      hasil.baru.push(rg(v));
      hasil.rencana.baru.push(v);
      return;
    }
    const beda = (Object.keys(v) as (keyof NilaiAkunDb)[]).filter((k) => a[k] !== v[k]);
    if (!beda.length) hasil.sama++;
    else {
      hasil.berubah.push({ ...rg(v), kolomBerubah: beda });
      hasil.rencana.berubah.push({ id: a.id, nilai: v });
    }
  });
  return hasil;
}

/** Semua baris masuk dalam satu transaksi; bila satu gagal, tidak ada yang berubah. */
export async function terapkanRencana(db: Db, rencana: { baru: NilaiAkunDb[]; berubah: { id: number; nilai: NilaiAkunDb }[] }) {
  await db.transaction(async (tx) => {
    for (let i = 0; i < rencana.baru.length; i += 500) {
      await tx.insert(akun).values(rencana.baru.slice(i, i + 500).map((v) => ({ ...v, sumber: "manual" as const })));
    }
    const sekarang = new Date();
    for (const b of rencana.berubah) await tx.update(akun).set({ ...b.nilai, diubahManualPada: sekarang }).where(and(eq(akun.id, b.id)));
  });
}
