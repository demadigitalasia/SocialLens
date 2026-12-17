import { desc, eq } from "drizzle-orm";
import type { Db } from "../db/ambil";
import { sumberData } from "../db/skema";
import { ambilTab } from "./sumber";
import { hitungRencana } from "./terapkan";
import { Gagal, urai } from "./urai";

export async function sumberAktif(db: Db) {
  const [s] = await db.select().from(sumberData).where(eq(sumberData.aktif, true)).orderBy(desc(sumberData.id)).limit(1);
  return s ?? null;
}

export async function periksaSumber(db: Db) {
  const s = await sumberAktif(db);
  if (!s) throw new Gagal("Belum ada sumber Google Sheets. Admin perlu menyimpannya dulu.");
  const { baris, ingat } = urai(await ambilTab(s.idSpreadsheet));
  return { sumber: s, baris, ingat, rencana: await hitungRencana(db, baris) };
}

export type RingkasCek = { baru: number; berubah: number; hilang: number; galat?: string };

export async function catatCek(db: Db, id: number, hasil: RingkasCek) {
  await db.update(sumberData).set({ pemeriksaanTerakhir: new Date(), hasilPemeriksaan: JSON.stringify(hasil) }).where(eq(sumberData.id, id));
}
export function bacaCek(teks: string | null | undefined): RingkasCek | null {
  try {
    return teks ? (JSON.parse(teks) as RingkasCek) : null;
  } catch {
    return null;
  }
}

export const JEDA_JAM: Record<string, number> = { harian: 24, "dua-kali": 12 };

/** Toleransi 5 menit agar jadwal per jam tidak meleset satu putaran. */
export const sudahWaktunya = (jadwal: string | null, terakhir: Date | null, kini = new Date()) =>
  !!JEDA_JAM[jadwal ?? ""] && (!terakhir || kini.getTime() - terakhir.getTime() >= JEDA_JAM[jadwal!] * 3600_000 - 5 * 60_000);
