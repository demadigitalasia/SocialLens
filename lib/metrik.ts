import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./db/ambil";
import { metrik } from "./db/skema";

export const KONDISI = ["", "Dikunci", "Tidak ditemukan"] as const;

/** Tanggal hari ini di Jakarta, bentuk yyyy-mm-dd. */
export const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

const tgl = (nama: string) => z.string().trim().pipe(z.iso.date(`${nama} harus berbentuk tahun-bulan-hari, misalnya 2026-12-17.`));

function angka(nama: string, bulat = true) {
  return z
    .string()
    .trim()
    .transform((t, ctx) => {
      if (!t) return null;
      const n = Number(t);
      if (!Number.isFinite(n) || n < 0 || n > 2_147_483_647 || (bulat && !Number.isInteger(n))) {
        ctx.addIssue({ code: "custom", message: `${nama} harus angka${bulat ? " bulat" : ""} nol atau lebih.` });
        return z.NEVER;
      }
      return n;
    });
}

const Isian = z.object({
  tanggal: tgl("Tanggal cek"),
  pengikut: angka("Pengikut"),
  mengikuti: angka("Mengikuti"),
  posting: angka("Jumlah posting"),
  postingTerakhir: z.union([z.string().trim().length(0).transform(() => null), tgl("Posting terakhir")]),
  posting30Hari: angka("Posting 30 hari"),
  interaksiPerPosting: angka("Interaksi per posting", false),
  kondisi: z.string().trim().transform((k) => (k.toLowerCase() === "normal" ? "" : k)).pipe(z.enum(KONDISI, "Kondisi harus kosong, Dikunci, atau Tidak ditemukan.")),
});

export type NilaiMetrik = z.output<typeof Isian>;

/** Satu aturan untuk form dan impor CSV. */
export function validasiMetrik(mentah: Record<string, unknown>, sekarang = hariIni()): { nilai: NilaiMetrik } | { galat: string } {
  const p = Isian.safeParse(mentah);
  if (!p.success) return { galat: p.error.issues[0].message };
  const v = p.data;
  if (v.tanggal > sekarang) return { galat: "Tanggal cek tidak boleh di masa depan." };
  if (v.postingTerakhir && v.postingTerakhir > v.tanggal) return { galat: "Posting terakhir tidak boleh setelah tanggal cek." };
  return { nilai: v };
}

/** Satu baris riwayat per akun per tanggal; tanggal yang sama diperbarui, tanggal lain tidak disentuh. */
export async function simpanMetrik(db: Pick<Db, "select" | "insert">, akunId: number, v: NilaiMetrik, sumber: "form" | "impor", oleh: string) {
  const [ada] = await db.select({ id: metrik.id }).from(metrik).where(and(eq(metrik.akunId, akunId), eq(metrik.tanggal, v.tanggal)));
  const isi = { ...v, sumber, diisiOleh: oleh };
  await db.insert(metrik).values({ akunId, ...isi }).onConflictDoUpdate({ target: [metrik.akunId, metrik.tanggal], set: isi });
  return ada ? ("diperbarui" as const) : ("ditambahkan" as const);
}
