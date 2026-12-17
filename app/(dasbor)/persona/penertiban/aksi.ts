"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { penertiban } from "@/lib/db/skema";
import { UNIT } from "@/lib/hitung/konstanta";

export type Hasil = { galat?: string; ok?: string; n?: number };

const Isian = z.object({
  unit: z.enum(UNIT, "Unit tidak dikenal."),
  status: z.string().trim().min(1, "Status wajib diisi.").max(60),
  akunDitutup: z.coerce.number("Akun ditutup harus angka.").int("Akun ditutup harus angka bulat.").min(0, "Akun ditutup tidak boleh negatif.").max(100_000),
  catatan: z.string().trim().max(500),
});

export async function simpanPenertiban(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin", "editor");
  const p = Isian.safeParse(Object.fromEntries(data));
  if (!p.success) return { galat: p.error.issues[0].message };
  const v = { ...p.data, diubahOleh: u.email, diubahPada: new Date() };
  const db = await ambilDb();
  const [lama] = await db.select().from(penertiban).where(eq(penertiban.unit, v.unit));
  await db.insert(penertiban).values(v).onConflictDoUpdate({ target: penertiban.unit, set: v });
  await catat(u.email, "penertiban-ubah", v.unit, {
    dari: lama ? { status: lama.status, akunDitutup: lama.akunDitutup, catatan: lama.catatan } : null,
    ke: p.data,
  });
  revalidatePath("/", "layout");
  return { ok: `Keputusan ${v.unit} disimpan.`, n: Date.now() };
}
