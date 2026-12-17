"use server";
import { z } from "zod";
import { GagalAI, tanya, type Jejak, type Pesan } from "@/lib/ai/deepseek";
import { alatHitung } from "@/lib/ai/hitung";
import { aiAktif, bacaPengaturan, konfigurasi, pakaiJatah } from "@/lib/ai/pengaturan";
import { wajibMasuk } from "@/lib/auth/sesi";
import { ambilData } from "@/lib/data";
import { ambilDb } from "@/lib/db/ambil";

const Riwayat = z
  .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).transform((s) => s.slice(0, 4000)) }))
  .min(1)
  .max(40);

export async function tanyaData(riwayat: Pesan[]): Promise<{ jawaban: string; jejak: Jejak[] } | { galat: string }> {
  const u = await wajibMasuk();
  const p = Riwayat.safeParse(riwayat);
  if (!p.success || p.data.at(-1)!.role !== "user") return { galat: "Pertanyaan kosong." };
  try {
    const db = await ambilDb();
    const s = await bacaPengaturan(db);
    if (!aiAktif(s)) return { galat: "Fitur AI belum aktif. Admin bisa mengaktifkannya di Admin › AI." };
    const k = await konfigurasi(db, u.email, s);
    await pakaiJatah(db, u.email, s.batas);
    const { D } = await ambilData();
    return await tanya(k, p.data.slice(-12), alatHitung(D as Parameters<typeof alatHitung>[0]));
  } catch (e) {
    if (e instanceof GagalAI) return { galat: e.message };
    console.error(e);
    return { galat: "Fitur AI gagal. Rinciannya ada di log server." };
  }
}
