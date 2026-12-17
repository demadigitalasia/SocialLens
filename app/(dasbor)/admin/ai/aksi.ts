"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { GagalAI, uji } from "@/lib/ai/deepseek";
import { bacaPengaturan, enkripsi, konfigurasi, MODEL, simpanNilai } from "@/lib/ai/pengaturan";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { pengaturan } from "@/lib/db/skema";

export type Hasil = { galat?: string; ok?: string; n?: number };

export async function aturAi(_: Hasil, data: FormData): Promise<Hasil> {
  const u = await wajibPeran("admin");
  const kerja = String(data.get("kerja") ?? "simpan");
  const gagal = (galat: string) => ({ galat, n: Date.now() });
  try {
    const db = await ambilDb();
    if (kerja === "uji") {
      await uji(await konfigurasi(db, u.email, await bacaPengaturan(db)));
      return { ok: "Koneksi berhasil.", n: Date.now() };
    }
    if (kerja === "hapus") {
      await db.delete(pengaturan).where(eq(pengaturan.kunci, "ai_kunci"));
      await catat(u.email, "ai-kunci-hapus", "DeepSeek");
      revalidatePath("/", "layout");
      return { ok: "Kunci tersimpan dihapus.", n: Date.now() };
    }
    const model = String(data.get("model") ?? "");
    const batas = Number(data.get("batas"));
    const kunci = String(data.get("kunci") ?? "").trim();
    if (!(MODEL as readonly string[]).includes(model)) return gagal("Model tidak dikenal.");
    if (!Number.isInteger(batas) || batas < 1 || batas > 1000) return gagal("Batas harian harus 1 sampai 1000.");
    if (kunci && (kunci.length < 20 || kunci.length > 200 || /\s/.test(kunci))) return gagal("Kunci API tidak berbentuk seperti kunci yang benar.");
    const rahasia = kunci ? enkripsi(kunci) : null;
    await simpanNilai(db, "ai_model", model);
    await simpanNilai(db, "ai_batas", String(batas));
    await simpanNilai(db, "ai_aktif", data.get("aktif") ? "ya" : "tidak");
    if (rahasia) await simpanNilai(db, "ai_kunci", rahasia, true, kunci.slice(-4));
    // Nilai kunci tidak pernah dicatat.
    await catat(u.email, "ai-atur", "DeepSeek", { model, batas, aktif: !!data.get("aktif"), kunciDiganti: !!kunci });
    revalidatePath("/", "layout");
    return { ok: "Pengaturan disimpan.", n: Date.now() };
  } catch (e) {
    if (e instanceof GagalAI) return gagal(e.message);
    console.error("aturAi gagal:", (e as Error).message);
    return gagal("Gagal menyimpan. Rinciannya ada di log server.");
  }
}
