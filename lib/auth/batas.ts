import { and, count, eq, gt } from "drizzle-orm";
import { ambilDb } from "../db/ambil";
import { percobaanMasuk } from "../db/skema";

/** Per email 5 kali. Per IP lebih longgar karena satu kantor bisa berbagi satu alamat IP. */
const BATAS = { email: 5, ip: 30 };
const MENIT = 15;

/** True bila salah satu kunci (email atau IP) sudah melewati batas gagal dalam 15 menit. */
export async function terkunci(kunci: string[]) {
  const db = await ambilDb();
  const sejak = new Date(Date.now() - MENIT * 60_000);
  for (const k of kunci) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(percobaanMasuk)
      .where(and(eq(percobaanMasuk.kunci, k), gt(percobaanMasuk.waktu, sejak)));
    if (n >= (k.startsWith("ip:") ? BATAS.ip : BATAS.email)) return true;
  }
  return false;
}

export async function catatGagal(kunci: string[]) {
  const db = await ambilDb();
  await db.insert(percobaanMasuk).values(kunci.map((k) => ({ kunci: k })));
}

export async function bersihkan(kunci: string) {
  await (await ambilDb()).delete(percobaanMasuk).where(eq(percobaanMasuk.kunci, kunci));
}
