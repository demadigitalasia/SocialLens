"use server";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { catat } from "@/lib/auth/audit";
import { bersihkan, catatGagal, terkunci } from "@/lib/auth/batas";
import { cocokSandi, HASH_TIRUAN } from "@/lib/auth/kata-sandi";
import { akhiriSesi, mulaiSesi, penggunaSaatIni } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { pengguna } from "@/lib/db/skema";

export type HasilMasuk = { galat?: string; email?: string };
const SALAH = "Email atau kata sandi salah.";

const Isian = z.object({ email: z.string().trim().toLowerCase().max(200), sandi: z.string().max(200), ke: z.string().optional() });

/** Hanya jalur di aplikasi ini yang boleh dipakai sebagai tujuan setelah masuk. */
function tujuanAman(ke?: string) {
  return ke && ke.startsWith("/") && !ke.startsWith("//") && !ke.startsWith("/\\") ? ke : "/";
}

export async function masuk(_: HasilMasuk, data: FormData): Promise<HasilMasuk> {
  const email0 = String(data.get("email") ?? "");
  const p = Isian.safeParse(Object.fromEntries(data));
  if (!p.success) return { galat: SALAH, email: email0 };
  const { email, sandi, ke } = p.data;
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "tanpa-ip";
  const kunci = [`email:${email}`, `ip:${ip}`];

  if (await terkunci(kunci)) {
    await catat(email, "masuk-ditolak-batas", "sesi");
    return { galat: "Terlalu banyak percobaan. Coba lagi dalam 15 menit.", email };
  }

  const db = await ambilDb();
  const [u] = await db.select().from(pengguna).where(eq(pengguna.email, email));
  // Selalu hitung hash agar waktu respons tidak membedakan email yang terdaftar.
  const cocok = await cocokSandi(sandi, u?.hashSandi ?? HASH_TIRUAN);
  if (!u || !u.aktif || !cocok) {
    await catatGagal(kunci);
    await catat(email, "masuk-gagal", "sesi");
    return { galat: SALAH, email };
  }
  await bersihkan(`email:${email}`);
  await mulaiSesi(u.id);
  await catat(u.email, "masuk", "sesi");
  redirect(u.wajibGanti ? "/profil" : tujuanAman(ke));
}

export async function keluar() {
  const u = await penggunaSaatIni();
  await akhiriSesi();
  if (u) await catat(u.email, "keluar", "sesi");
  redirect("/masuk");
}
