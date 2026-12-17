"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { catat } from "@/lib/auth/audit";
import { cocokSandi, hashSandi, periksaSandi } from "@/lib/auth/kata-sandi";
import { mulaiSesi, wajibMasuk } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { pengguna, sesi } from "@/lib/db/skema";

export type HasilGanti = { galat?: string };

export async function gantiSandi(_: HasilGanti, data: FormData): Promise<HasilGanti> {
  const u = await wajibMasuk({ bolehWajibGanti: true });
  const lama = String(data.get("lama") ?? "");
  const baru = String(data.get("baru") ?? "");
  const ulang = String(data.get("ulang") ?? "");
  const db = await ambilDb();
  const [r] = await db.select().from(pengguna).where(eq(pengguna.id, u.id));
  if (!r || !(await cocokSandi(lama, r.hashSandi))) return { galat: "Kata sandi lama salah." };
  const alasan = periksaSandi(baru);
  if (alasan) return { galat: alasan };
  if (baru !== ulang) return { galat: "Pengulangan kata sandi baru tidak sama." };
  if (baru === lama) return { galat: "Kata sandi baru harus berbeda dari yang lama." };
  await db.update(pengguna).set({ hashSandi: await hashSandi(baru), wajibGanti: false }).where(eq(pengguna.id, u.id));
  // Semua sesi lama dicabut, lalu sesi baru dibuat untuk perangkat ini.
  await db.delete(sesi).where(eq(sesi.penggunaId, u.id));
  await mulaiSesi(u.id);
  await catat(u.email, "ganti-sandi", u.email);
  redirect("/");
}
