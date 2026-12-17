import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { and, count, eq, gte } from "drizzle-orm";
import type { Db } from "../db/ambil";
import { aiPemakaian, pengaturan } from "../db/skema";
import { GagalAI, type Konfigurasi } from "./deepseek";

export const MODEL = ["deepseek-flash", "deepseek-v4-pro"] as const;
/** Baris penanda di ai_pemakaian: satu per pertanyaan, untuk batas harian. */
export const PENANDA = "(pertanyaan)";

function kunciEnkripsi() {
  const t = process.env.ENCRYPTION_KEY?.trim() ?? "";
  const k = /^[0-9a-f]{64}$/i.test(t) ? Buffer.from(t, "hex") : Buffer.from(t, "base64");
  return k.length === 32 ? k : null;
}
export const bisaSimpanKunci = () => !!kunciEnkripsi();

export function enkripsi(teks: string) {
  const k = kunciEnkripsi();
  if (!k) throw new GagalAI("ENCRYPTION_KEY belum diisi di server, jadi kunci API tidak bisa disimpan.");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const isi = Buffer.concat([c.update(teks, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), isi].map((b) => b.toString("base64")).join(".");
}

export function dekripsi(teks: string) {
  const k = kunciEnkripsi();
  const [iv, tag, isi] = teks.split(".").map((s) => Buffer.from(s, "base64"));
  if (!k || !isi || tag.length !== 16) throw new GagalAI("Kunci API tersimpan tidak bisa dibuka. Masukkan ulang di Admin › AI.");
  const d = createDecipheriv("aes-256-gcm", k, iv);
  d.setAuthTag(tag);
  try {
    return Buffer.concat([d.update(isi), d.final()]).toString("utf8");
  } catch {
    throw new GagalAI("Kunci API tersimpan tidak bisa dibuka. Masukkan ulang di Admin › AI.");
  }
}

export async function bacaPengaturan(db: Db) {
  const baris = new Map((await db.select().from(pengaturan)).map((r) => [r.kunci, r]));
  const kunci = baris.get("ai_kunci");
  const model = baris.get("ai_model")?.nilai || process.env.DEEPSEEK_MODEL || MODEL[0];
  return {
    model,
    nyala: baris.get("ai_aktif")?.nilai !== "tidak",
    batas: Number(baris.get("ai_batas")?.nilai ?? 30),
    kunciTersimpan: kunci?.nilai ?? "",
    empatAkhir: kunci?.empatAkhir ?? "",
    kunciServer: !!process.env.DEEPSEEK_API_KEY,
    adaKunci: !!(kunci?.nilai || process.env.DEEPSEEK_API_KEY),
  };
}
export const aiAktif = (p: { nyala: boolean; adaKunci: boolean }) => p.nyala && p.adaKunci;

export async function simpanNilai(db: Db, kunci: string, nilai: string, rahasia = false, empatAkhir: string | null = null) {
  const isi = { nilai, rahasia, empatAkhir, diubahPada: new Date() };
  await db.insert(pengaturan).values({ kunci, ...isi }).onConflictDoUpdate({ target: pengaturan.kunci, set: isi });
}

export async function konfigurasi(db: Db, oleh: string, p: Awaited<ReturnType<typeof bacaPengaturan>>): Promise<Konfigurasi> {
  const kunci = p.kunciTersimpan ? dekripsi(p.kunciTersimpan) : (process.env.DEEPSEEK_API_KEY ?? "");
  if (!kunci) throw new GagalAI("Kunci API DeepSeek belum diisi. Admin bisa mengisinya di Admin › AI.");
  return {
    kunci,
    model: p.model,
    catat: async (tokenMasuk, tokenCache, tokenKeluar) => {
      await db.insert(aiPemakaian).values({ pengguna: oleh, model: p.model, tokenMasuk, tokenCache, tokenKeluar });
    },
  };
}

const awalHariIni = (kini = new Date()) => new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(kini)}T00:00:00+07:00`);

/** Memakai satu jatah harian; menolak bila sudah habis. */
export async function pakaiJatah(db: Db, oleh: string, batas: number) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(aiPemakaian)
    .where(and(eq(aiPemakaian.pengguna, oleh), eq(aiPemakaian.model, PENANDA), gte(aiPemakaian.waktu, awalHariIni())));
  if (n >= batas) throw new GagalAI(`Batas ${batas} pertanyaan per hari sudah habis. Coba lagi besok.`);
  await db.insert(aiPemakaian).values({ pengguna: oleh, model: PENANDA });
}
