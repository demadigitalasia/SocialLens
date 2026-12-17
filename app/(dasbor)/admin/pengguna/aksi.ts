"use server";
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { catat } from "@/lib/auth/audit";
import { hashSandi, periksaSandi } from "@/lib/auth/kata-sandi";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { pengguna, sesi } from "@/lib/db/skema";

export type Hasil = { galat?: string; ok?: string };

const Baru = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Format email salah.")),
  nama: z.string().trim().min(1, "Nama wajib diisi.").max(100),
  peran: z.enum(["admin", "editor", "pembaca"]),
  sandi: z.string(),
});

export async function tambahPengguna(_: Hasil, data: FormData): Promise<Hasil> {
  const a = await wajibPeran("admin");
  const p = Baru.safeParse(Object.fromEntries(data));
  if (!p.success) return { galat: p.error.issues[0].message };
  const alasan = periksaSandi(p.data.sandi);
  if (alasan) return { galat: alasan };
  const db = await ambilDb();
  const [ada] = await db.select({ id: pengguna.id }).from(pengguna).where(eq(pengguna.email, p.data.email));
  if (ada) return { galat: "Email itu sudah terdaftar." };
  const { sandi, ...isi } = p.data;
  await db.insert(pengguna).values({ ...isi, hashSandi: await hashSandi(sandi), wajibGanti: true });
  await catat(a.email, "pengguna-tambah", isi.email, { peran: isi.peran });
  revalidatePath("/admin/pengguna");
  return { ok: `Pengguna ${isi.email} dibuat. Pengguna wajib mengganti kata sandi saat masuk pertama.` };
}

/** Admin terakhir yang aktif tidak boleh dinonaktifkan atau diturunkan. */
async function adminLain(id: number) {
  const db = await ambilDb();
  const [{ n }] = await db.select({ n: count() }).from(pengguna).where(and(eq(pengguna.peran, "admin"), eq(pengguna.aktif, true), ne(pengguna.id, id)));
  return n > 0;
}

export async function ubahPengguna(data: FormData): Promise<void> {
  const a = await wajibPeran("admin");
  const id = Number(data.get("id"));
  const aksi = String(data.get("aksi"));
  const db = await ambilDb();
  const [u] = await db.select().from(pengguna).where(eq(pengguna.id, id));
  if (!u) return;
  if (aksi === "peran") {
    const peran = z.enum(["admin", "editor", "pembaca"]).parse(data.get("peran"));
    if (u.peran === "admin" && peran !== "admin" && !(await adminLain(id))) return;
    await db.update(pengguna).set({ peran }).where(eq(pengguna.id, id));
    await catat(a.email, "pengguna-peran", u.email, { dari: u.peran, ke: peran });
  } else if (aksi === "aktif" || aksi === "nonaktif") {
    if (aksi === "nonaktif") {
      if (u.peran === "admin" && !(await adminLain(id))) return;
      await db.update(pengguna).set({ aktif: false }).where(eq(pengguna.id, id));
      await db.delete(sesi).where(eq(sesi.penggunaId, id));
    } else {
      await db.update(pengguna).set({ aktif: true }).where(eq(pengguna.id, id));
    }
    await catat(a.email, `pengguna-${aksi}`, u.email);
  } else if (aksi === "reset") {
    const sandi = String(data.get("sandi") ?? "");
    if (periksaSandi(sandi)) return;
    await db.update(pengguna).set({ hashSandi: await hashSandi(sandi), wajibGanti: true }).where(eq(pengguna.id, id));
    await db.delete(sesi).where(eq(sesi.penggunaId, id));
    await catat(a.email, "pengguna-reset-sandi", u.email);
  }
  revalidatePath("/admin/pengguna");
}
