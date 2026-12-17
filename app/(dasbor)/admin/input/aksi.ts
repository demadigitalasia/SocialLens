"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { validasiAkun } from "@/lib/akun-validasi";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun } from "@/lib/db/skema";

export type Hasil = { galat?: string; ok?: string; isi?: Record<string, string>; n?: number };

export async function simpanAkun(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin", "editor");
  const isi = Object.fromEntries([...data].filter(([, x]) => typeof x === "string")) as Record<string, string>;
  const gagal = (galat: string): Hasil => ({ galat, isi, n: Date.now() });
  const p = validasiAkun(isi);
  if ("galat" in p) return gagal(p.galat);
  const v = p.nilai;

  const db = await ambilDb();
  const id = Number(data.get("id")) || null;
  const [dobel] = await db
    .select({ id: akun.id })
    .from(akun)
    .where(and(eq(akun.unit, v.unit), eq(akun.platform, v.platform), eq(akun.kunci, v.kunci), id ? ne(akun.id, id) : undefined));
  if (dobel) return gagal(`Akun itu sudah ada di ${v.unit} (nomor ${dobel.id}).`);

  const sasaran = `${v.platform} ${v.nama || v.email} (${v.unit})`;
  if (id) {
    const [lama] = await db.select().from(akun).where(eq(akun.id, id));
    if (!lama) return gagal("Akun tidak ditemukan.");
    await db.update(akun).set({ ...v, diubahManualPada: new Date() }).where(eq(akun.id, id));
    const beda = Object.fromEntries(
      Object.entries(v)
        .filter(([k, n]) => (lama as Record<string, unknown>)[k] !== n)
        .map(([k, n]) => [k, { dari: (lama as Record<string, unknown>)[k], ke: n }]),
    );
    // Email dan PIC hanya terbaca Admin; Editor hanya melihat nama kolom yang berubah.
    await catat(u.email, "akun-ubah", sasaran, { id, ...(u.peran === "admin" ? { beda } : { kolom: Object.keys(beda) }) });
  } else {
    await db.insert(akun).values({ ...v, sumber: "manual" });
    await catat(u.email, "akun-tambah", sasaran);
  }
  revalidatePath("/", "layout");
  return { ok: id ? "Perubahan disimpan." : "Akun ditambahkan.", n: Date.now() };
}
