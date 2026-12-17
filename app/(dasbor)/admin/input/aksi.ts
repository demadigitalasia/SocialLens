"use server";
import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hapusAkunLunak } from "@/lib/akun-hapus";
import { validasiAkun } from "@/lib/akun-validasi";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun } from "@/lib/db/skema";
import { simpanMetrik, validasiMetrik } from "@/lib/metrik";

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
    .select({ id: akun.id, dihapus: akun.dihapusPada })
    .from(akun)
    .where(and(eq(akun.unit, v.unit), eq(akun.platform, v.platform), eq(akun.kunci, v.kunci), id ? ne(akun.id, id) : undefined));
  if (dobel?.dihapus) return gagal(`Akun itu ada di ${v.unit} tetapi terhapus (nomor ${dobel.id}). Admin bisa memulihkannya di Riwayat.`);
  if (dobel) return gagal(`Akun itu sudah ada di ${v.unit} (nomor ${dobel.id}).`);

  const sasaran = `${v.platform} ${v.nama || v.email} (${v.unit})`;
  if (id) {
    const [lama] = await db.select().from(akun).where(eq(akun.id, id));
    if (!lama || lama.dihapusPada) return gagal("Akun tidak ditemukan.");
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
  const lain = v.nama
    ? (await db.select({ unit: akun.unit }).from(akun).where(and(eq(akun.platform, v.platform), eq(akun.kunci, v.kunci), ne(akun.unit, v.unit), isNull(akun.dihapusPada)))).map((r) => r.unit)
    : [];
  const ingat = lain.length ? ` Perhatian: nama ini juga tercatat di ${lain.join(", ")}.` : "";
  return { ok: (id ? "Perubahan disimpan." : "Akun ditambahkan.") + ingat, n: Date.now() };
}

export async function hapusAkun(data: FormData) {
  const u = await wajibPeran("admin", "editor");
  const r = await hapusAkunLunak(await ambilDb(), Number(data.get("id")) || 0);
  if (r) await catat(u.email, "akun-hapus", `${r.platform} ${r.nama || r.email} (${r.unit})`, { id: r.id });
  revalidatePath("/", "layout");
}

export async function isiMetrik(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin", "editor");
  const isi = Object.fromEntries([...data].filter(([, x]) => typeof x === "string")) as Record<string, string>;
  const gagal = (galat: string): Hasil => ({ galat, isi, n: Date.now() });
  const p = validasiMetrik(isi);
  if ("galat" in p) return gagal(p.galat);
  const db = await ambilDb();
  const [a] = await db.select().from(akun).where(and(eq(akun.id, Number(data.get("id")) || 0), isNull(akun.dihapusPada)));
  if (!a) return gagal("Akun tidak ditemukan.");
  const jadi = await simpanMetrik(db, a.id, p.nilai, "form", u.email);
  await catat(u.email, "metrik-isi", `${a.platform} ${a.nama} (${a.unit})`, { id: a.id, ...p.nilai });
  revalidatePath("/", "layout");
  return { ok: `Metrik ${p.nilai.tanggal} ${jadi}.`, n: Date.now() };
}
