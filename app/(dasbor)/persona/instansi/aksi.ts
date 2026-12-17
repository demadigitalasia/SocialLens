"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { namaInstansi } from "@/lib/db/skema";
import { PLATFORM, UNIT } from "@/lib/hitung/konstanta";

export type Hasil = { galat?: string; ok?: string; isi?: Record<string, string>; n?: number };

const Isian = z.object({
  unit: z.enum(UNIT, "Unit tidak dikenal."),
  bagian: z.string().trim().max(120),
  platform: z.enum(PLATFORM, "Platform tidak dikenal."),
  akun: z.string().trim().min(1, "Nama akun atau pola wajib diisi.").max(200),
  jumlah: z.coerce.number("Jumlah harus angka.").int("Jumlah harus angka bulat.").min(1, "Jumlah minimal 1.").max(100_000),
  alasan: z.string().trim().max(300),
});

export async function simpanInstansi(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin", "editor");
  const isi = Object.fromEntries([...data].filter(([, x]) => typeof x === "string")) as Record<string, string>;
  const gagal = (galat: string): Hasil => ({ galat, isi, n: Date.now() });
  const p = Isian.safeParse(isi);
  if (!p.success) return gagal(p.error.issues[0].message);
  const db = await ambilDb();
  const id = Number(data.get("id")) || null;
  if (id) {
    const [r] = await db.update(namaInstansi).set(p.data).where(eq(namaInstansi.id, id)).returning();
    if (!r) return gagal("Baris tidak ditemukan.");
  } else await db.insert(namaInstansi).values(p.data);
  await catat(u.email, id ? "instansi-ubah" : "instansi-tambah", `${p.data.platform} ${p.data.akun} (${p.data.unit})`, p.data);
  revalidatePath("/", "layout");
  if (id) redirect("/persona/instansi");
  return { ok: "Ditambahkan ke daftar.", n: Date.now() };
}

export async function hapusInstansi(data: FormData) {
  const u = await wajibPeran("admin", "editor");
  const [r] = await (await ambilDb()).delete(namaInstansi).where(eq(namaInstansi.id, Number(data.get("id")) || 0)).returning();
  // Isi lengkap dicatat agar bisa dimasukkan lagi bila salah hapus.
  if (r) await catat(u.email, "instansi-hapus", `${r.platform} ${r.akun} (${r.unit})`, r);
  revalidatePath("/", "layout");
}
