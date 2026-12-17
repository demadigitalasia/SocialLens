import { SKEMA } from "./hitung";

/** Kesalahan yang pesannya boleh ditampilkan ke pengguna. */
export class GagalAI extends Error {}

export type Konfigurasi = { kunci: string; model: string; catat: (masuk: number, cache: number, keluar: number) => Promise<void> };
export type Pesan = { role: "user" | "assistant"; content: string };
export type Jejak = { fungsi: string; argumen: Record<string, unknown> };
const MAKS_PUTARAN = 6;

const SISTEM_TANYA = `Anda asisten analisis di SocialLens, dashboard internal pemantauan akun media sosial unit kerja Kemendagri.
Klaster Official adalah akun resmi unit. Klaster Persona adalah akun lain yang tercatat di unit, termasuk akun anonim, yang sedang ditinjau dan ditertibkan.

Aturan:
- Setiap angka harus berasal dari hasil fungsi pada percakapan ini. Jangan menebak, membulatkan secara diam-diam, atau menghitung sendiri angka yang bisa diminta dari fungsi.
- Jika data tidak tersedia, katakan dengan jelas apa yang tidak ada. Jangan mengarang.
- Jawab dalam bahasa Indonesia yang lugas. Mulai dengan jawabannya, lalu rincian seperlunya. Pakai daftar berpoin bila perlu, jangan pakai tabel.
- Sebut batasan data bila memengaruhi jawaban, misalnya tanggal pemeriksaan atau perbedaan cara hitung interaksi.
- Jangan membantu membuat konten, komentar, atau strategi untuk akun Persona atau akun anonim. Untuk klaster itu, bantu hanya pendataan, peninjauan, dan penertiban.`;

const SISTEM_RINGKAS = `Anda menulis ringkasan perubahan data untuk tim SocialLens, dashboard internal akun media sosial unit kerja Kemendagri.
Tulis 2 sampai 4 kalimat bahasa Indonesia yang lugas: apa yang paling berubah, di unit mana, dan apa yang perlu dicek sebelum perubahan diterapkan.
Pakai hanya angka dari data yang diberikan. Jangan pakai judul, tabel, atau daftar.`;

type Jawab = { content?: string | null; tool_calls?: { id: string; function: { name: string; arguments?: string } }[] };

async function panggil(k: Konfigurasi, messages: object[], tools?: object[]): Promise<Jawab> {
  const alamat = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
  let r: Response;
  try {
    r = await fetch(`${alamat}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${k.kunci}` },
      body: JSON.stringify({ model: k.model, messages, thinking: { type: "disabled" }, max_tokens: 1500, temperature: 0.2, ...(tools ? { tools } : {}) }),
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new GagalAI("DeepSeek tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.");
  }
  if (!r.ok) {
    throw new GagalAI(
      ({ 401: "Kunci API DeepSeek ditolak.", 402: "Saldo DeepSeek habis. Isi saldo di platform DeepSeek, lalu coba lagi.", 429: "Terlalu banyak permintaan ke DeepSeek. Tunggu sebentar, lalu coba lagi." } as Record<number, string>)[r.status]
        ?? `DeepSeek menolak permintaan (kode ${r.status}). Coba lagi nanti.`,
    );
  }
  const j = await r.json().catch(() => null);
  const u = j?.usage ?? {};
  await k.catat(u.prompt_tokens ?? 0, u.prompt_cache_hit_tokens ?? 0, u.completion_tokens ?? 0);
  const m = j?.choices?.[0]?.message;
  if (!m) throw new GagalAI("DeepSeek tidak memberi jawaban. Coba lagi.");
  return m;
}

export async function tanya(k: Konfigurasi, riwayat: Pesan[], alat: Record<string, (a: Record<string, unknown>) => unknown>) {
  const pesan: object[] = [{ role: "system", content: SISTEM_TANYA }, ...riwayat];
  const jejak: Jejak[] = [];
  for (let i = 0; i < MAKS_PUTARAN; i++) {
    const m = await panggil(k, pesan, SKEMA);
    if (!m.tool_calls?.length) {
      const jawaban = (m.content ?? "").trim();
      if (!jawaban) throw new GagalAI("DeepSeek tidak memberi jawaban. Coba ulangi pertanyaannya.");
      return { jawaban, jejak };
    }
    pesan.push({ role: "assistant", content: m.content ?? "", tool_calls: m.tool_calls });
    for (const c of m.tool_calls) {
      let hasil: unknown;
      try {
        const argumen = JSON.parse(c.function.arguments || "{}");
        if (!Object.hasOwn(alat, c.function.name)) throw new Error(`fungsi ${c.function.name} tidak ada`);
        hasil = alat[c.function.name](argumen);
        jejak.push({ fungsi: c.function.name, argumen });
      } catch (e) {
        hasil = { galat: `Panggilan tidak valid: ${(e as Error).message}` };
      }
      pesan.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(hasil) });
    }
  }
  throw new GagalAI("Pertanyaan ini butuh terlalu banyak langkah. Coba pecah menjadi pertanyaan yang lebih sempit.");
}

export async function ringkas(k: Konfigurasi, statistik: object) {
  const m = await panggil(k, [{ role: "system", content: SISTEM_RINGKAS }, { role: "user", content: JSON.stringify(statistik) }]);
  const t = (m.content ?? "").trim();
  if (!t) throw new GagalAI("DeepSeek tidak memberi ringkasan. Coba lagi.");
  return t;
}

export async function uji(k: Konfigurasi) {
  await panggil(k, [{ role: "user", content: "Balas dengan kata: siap" }]);
}
