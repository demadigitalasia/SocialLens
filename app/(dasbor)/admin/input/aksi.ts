"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun } from "@/lib/db/skema";
import { PLATFORM, UNIT } from "@/lib/hitung/konstanta";
import { kunciAkun } from "@/lib/impor/baca";

export type Hasil = { galat?: string; ok?: string; isi?: Record<string, string>; n?: number };

const DOMAIN: Record<string, string[]> = {
  Instagram: ["instagram.com"],
  Facebook: ["facebook.com", "fb.com", "fb.watch"],
  TikTok: ["tiktok.com"],
  X: ["x.com", "twitter.com"],
  YouTube: ["youtube.com", "youtu.be"],
};

const Isian = z.object({
  klaster: z.enum(["official", "persona"]),
  unit: z.enum(UNIT),
  bagian: z.string().trim().max(120),
  platform: z.enum(PLATFORM),
  nama: z.string().trim().max(120),
  tautan: z.string().trim().max(500),
  email: z.string().trim().toLowerCase().max(200),
  pic: z.string().trim().max(120),
  perluKonfirmasi: z.enum(["Ya", "Tidak"]),
  dasarKlasifikasi: z.string().trim().min(1, "Dasar klasifikasi wajib diisi.").max(200),
  keterangan: z.string().trim().max(500),
});

/** Nama akun: buang @, dan bila yang ditempel tautan profil, ambil nama dari jalurnya. */
function bersihkanNama(nama: string) {
  const t = nama.trim();
  if (/^https?:\/\//i.test(t)) {
    try {
      const seg = new URL(t).pathname.split("/").filter(Boolean);
      return (seg[0] === "channel" || seg[0] === "user" || seg[0] === "c" ? seg[1] : seg[0] ?? "").replace(/^@/, "");
    } catch {
      return "";
    }
  }
  return t.replace(/^@+/, "");
}

function cekTautan(tautan: string, platform: string) {
  if (!tautan) return null;
  let u: URL;
  try {
    u = new URL(tautan);
  } catch {
    return "Tautan tidak valid.";
  }
  if (u.protocol !== "https:") return "Tautan harus diawali https://.";
  const h = u.hostname.replace(/^(www|m|web)\./, "");
  if (!DOMAIN[platform].some((d) => h === d || h.endsWith("." + d))) return `Tautan tidak sesuai platform ${platform}.`;
  return null;
}

export async function simpanAkun(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin", "editor");
  const isi = Object.fromEntries([...data].filter(([, x]) => typeof x === "string")) as Record<string, string>;
  const gagal = (galat: string): Hasil => ({ galat, isi, n: Date.now() });
  const p = Isian.safeParse(Object.fromEntries(data));
  if (!p.success) return gagal(p.error.issues[0].message);
  const v = { ...p.data, nama: bersihkanNama(p.data.nama) };
  if (!v.nama && !v.email) return gagal("Isi nama akun atau email.");
  if (v.email && !z.email().safeParse(v.email).success) return gagal("Format email salah.");
  const salahTautan = cekTautan(v.tautan, v.platform);
  if (salahTautan) return gagal(salahTautan);

  const kunci = kunciAkun(v.nama, v.email);
  const db = await ambilDb();
  const id = Number(data.get("id")) || null;
  const [dobel] = await db
    .select({ id: akun.id })
    .from(akun)
    .where(and(eq(akun.unit, v.unit), eq(akun.platform, v.platform), eq(akun.kunci, kunci), id ? ne(akun.id, id) : undefined));
  if (dobel) return gagal(`Akun itu sudah ada di ${v.unit} (nomor ${dobel.id}).`);

  const nilai = {
    klaster: v.klaster,
    unit: v.unit,
    bagian: v.bagian,
    platform: v.platform,
    nama: v.nama,
    kunci,
    email: v.email,
    pic: v.pic,
    perluKonfirmasi: v.perluKonfirmasi === "Ya",
    dasarKlasifikasi: v.dasarKlasifikasi,
    keterangan: v.keterangan,
    tautan: v.tautan,
  };
  if (id) {
    const [lama] = await db.select().from(akun).where(eq(akun.id, id));
    if (!lama) return gagal("Akun tidak ditemukan.");
    await db.update(akun).set({ ...nilai, diubahManualPada: new Date() }).where(eq(akun.id, id));
    const beda = Object.fromEntries(Object.entries(nilai).filter(([k, n]) => (lama as Record<string, unknown>)[k] !== n).map(([k, n]) => [k, { dari: (lama as Record<string, unknown>)[k], ke: n }]));
    await catat(u.email, "akun-ubah", `${v.platform} ${v.nama || v.email} (${v.unit})`, { id, ...(u.peran === "admin" ? { beda } : { kolom: Object.keys(beda) }) });
  } else {
    await db.insert(akun).values({ ...nilai, sumber: "manual" });
    await catat(u.email, "akun-tambah", `${v.platform} ${v.nama || v.email} (${v.unit})`);
  }
  revalidatePath("/", "layout");
  return { ok: id ? "Perubahan disimpan." : "Akun ditambahkan.", n: Date.now() };
}
