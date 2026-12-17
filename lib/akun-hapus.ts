import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { Db } from "./db/ambil";
import { akun } from "./db/skema";

/** Hapus lunak: akun disembunyikan, riwayat metriknya tetap ada. Mengembalikan null bila tidak ada yang berubah. */
export async function hapusAkunLunak(db: Db, id: number) {
  const [r] = await db.update(akun).set({ dihapusPada: new Date() }).where(and(eq(akun.id, id), isNull(akun.dihapusPada))).returning();
  return r ?? null;
}

export async function pulihkanAkun(db: Db, id: number) {
  const [r] = await db.update(akun).set({ dihapusPada: null }).where(and(eq(akun.id, id), isNotNull(akun.dihapusPada))).returning();
  return r ?? null;
}
