import { z } from "zod";
import { PLATFORM, UNIT } from "./hitung/konstanta";
import { kunciAkun } from "./impor/baca";

const DOMAIN: Record<string, string[]> = {
  Instagram: ["instagram.com"],
  Facebook: ["facebook.com", "fb.com", "fb.watch"],
  TikTok: ["tiktok.com"],
  X: ["x.com", "twitter.com"],
  YouTube: ["youtube.com", "youtu.be"],
};

const Isian = z.object({
  klaster: z.enum(["official", "persona"], "Klaster harus official atau persona."),
  unit: z.enum(UNIT, "Unit tidak dikenal."),
  bagian: z.string().trim().max(120),
  platform: z.enum(PLATFORM, "Platform tidak dikenal."),
  nama: z.string().trim().max(120),
  tautan: z.string().trim().max(500),
  email: z.string().trim().toLowerCase().max(200),
  pic: z.string().trim().max(120),
  perluKonfirmasi: z.enum(["Ya", "Tidak"], "Perlu konfirmasi harus Ya atau Tidak."),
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

export type NilaiAkunDb = {
  klaster: "official" | "persona";
  unit: string;
  bagian: string;
  platform: string;
  nama: string;
  kunci: string;
  email: string;
  pic: string;
  perluKonfirmasi: boolean;
  dasarKlasifikasi: string;
  keterangan: string;
  tautan: string;
};

/** Satu aturan untuk form dan impor CSV. Mengembalikan nilai siap simpan atau alasan penolakan. */
export function validasiAkun(mentah: Record<string, unknown>): { nilai: NilaiAkunDb } | { galat: string } {
  const p = Isian.safeParse(mentah);
  if (!p.success) return { galat: p.error.issues[0].message };
  const v = { ...p.data, nama: bersihkanNama(p.data.nama) };
  if (!v.nama && !v.email) return { galat: "Isi nama akun atau email." };
  if (v.email && !z.email().safeParse(v.email).success) return { galat: "Format email salah." };
  const salah = cekTautan(v.tautan, v.platform);
  if (salah) return { galat: salah };
  return {
    nilai: {
      klaster: v.klaster,
      unit: v.unit,
      bagian: v.bagian,
      platform: v.platform,
      nama: v.nama,
      kunci: kunciAkun(v.nama, v.email),
      email: v.email,
      pic: v.pic,
      perluKonfirmasi: v.perluKonfirmasi === "Ya",
      dasarKlasifikasi: v.dasarKlasifikasi,
      keterangan: v.keterangan,
      tautan: v.tautan,
    },
  };
}
