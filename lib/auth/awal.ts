import { count } from "drizzle-orm";
import type { Db } from "../db/ambil";
import { pengguna } from "../db/skema";
import { hashSandi, periksaSandi } from "./kata-sandi";

/**
 * Bila belum ada pengguna sama sekali, buat Admin dari ADMIN_AWAL_EMAIL dan ADMIN_AWAL_PASSWORD.
 * Setelah akun terbentuk, kedua variabel sebaiknya dihapus dari lingkungan server.
 */
export async function pastikanAdminAwal(db: Db) {
  const email = process.env.ADMIN_AWAL_EMAIL?.trim().toLowerCase();
  const sandi = process.env.ADMIN_AWAL_PASSWORD;
  if (!email || !sandi) return;
  const [{ n }] = await db.select({ n: count() }).from(pengguna);
  if (n > 0) return;
  const alasan = periksaSandi(sandi);
  if (alasan) throw new Error(`ADMIN_AWAL_PASSWORD ditolak: ${alasan}`);
  await db.insert(pengguna).values({ email, nama: "Admin", peran: "admin", hashSandi: await hashSandi(sandi) });
}
