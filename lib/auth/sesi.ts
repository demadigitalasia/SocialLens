import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ambilDb } from "../db/ambil";
import { pengguna, sesi } from "../db/skema";

export const NAMA_COOKIE = "sl_sesi";
const JAM = 12;
export type Peran = "admin" | "editor" | "pembaca";
export type Pengguna = { id: number; email: string; nama: string; peran: Peran; wajibGanti: boolean };

const sidik = (token: string) => createHash("sha256").update(token).digest("hex");

export async function mulaiSesi(penggunaId: number) {
  const db = await ambilDb();
  const token = randomBytes(32).toString("base64url");
  const berakhir = new Date(Date.now() + JAM * 3600_000);
  await db.delete(sesi).where(lt(sesi.berakhir, new Date()));
  await db.insert(sesi).values({ id: sidik(token), penggunaId, berakhir });
  (await cookies()).set(NAMA_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: berakhir,
  });
}

export async function akhiriSesi() {
  const c = await cookies();
  const token = c.get(NAMA_COOKIE)?.value;
  if (token) await (await ambilDb()).delete(sesi).where(eq(sesi.id, sidik(token)));
  c.delete(NAMA_COOKIE);
}

/** Pengguna yang sedang masuk, atau null. Dihitung sekali per permintaan. */
export const penggunaSaatIni = cache(async (): Promise<Pengguna | null> => {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  if (!token) return null;
  const db = await ambilDb();
  const [r] = await db
    .select({ id: pengguna.id, email: pengguna.email, nama: pengguna.nama, peran: pengguna.peran, wajibGanti: pengguna.wajibGanti })
    .from(sesi)
    .innerJoin(pengguna, eq(pengguna.id, sesi.penggunaId))
    .where(and(eq(sesi.id, sidik(token)), gt(sesi.berakhir, new Date()), eq(pengguna.aktif, true)));
  return r ?? null;
});

/** Untuk halaman: ke /masuk bila belum masuk, ke /profil bila wajib ganti kata sandi. */
export async function wajibMasuk(opsi: { bolehWajibGanti?: boolean } = {}): Promise<Pengguna> {
  const u = await penggunaSaatIni();
  if (!u) redirect("/masuk");
  if (u.wajibGanti && !opsi.bolehWajibGanti) redirect("/profil");
  return u;
}

/** Untuk halaman dan aksi khusus peran. Peran yang tidak cocok mendapat 404 agar halaman tidak ketahuan. */
export async function wajibPeran(...boleh: Peran[]): Promise<Pengguna> {
  const u = await wajibMasuk();
  if (!boleh.includes(u.peran)) notFound();
  return u;
}
