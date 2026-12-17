import { gte, ne, and } from "drizzle-orm";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { bacaPengaturan, bisaSimpanKunci, MODEL, PENANDA } from "@/lib/ai/pengaturan";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { aiPemakaian } from "@/lib/db/skema";
import { nf } from "@/lib/format";
import { FormAi } from "./form-ai";

export const metadata = { title: "AI | SocialLens" };
const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const sejak = (n: number) => new Date(Date.now() - n * 864e5);

export default async function Ai() {
  await wajibPeran("admin");
  const db = await ambilDb();
  const p = await bacaPengaturan(db);
  const baris = await db.select().from(aiPemakaian).where(and(ne(aiPemakaian.model, PENANDA), gte(aiPemakaian.waktu, sejak(30))));
  const per = new Map<string, { n: number; masuk: number; cache: number; keluar: number }>();
  for (const r of baris) {
    const t = per.get(hari.format(r.waktu)) ?? { n: 0, masuk: 0, cache: 0, keluar: 0 };
    per.set(hari.format(r.waktu), { n: t.n + 1, masuk: t.masuk + r.tokenMasuk, cache: t.cache + r.tokenCache, keluar: t.keluar + r.tokenKeluar });
  }
  return (
    <>
      <Kepala judul="AI" sub="Kunci DeepSeek untuk Tanya data dan ringkasan refresh." />
      <div className="g">
        <Kartu judul="Pengaturan" catatan="Yang dikirim ke DeepSeek: pertanyaan, hasil hitungan, dan nama akun Official. Email, PIC, dan nama akun Persona tidak dikirim.">
          <FormAi model={p.model} daftar={MODEL} batas={p.batas} nyala={p.nyala} empatAkhir={p.empatAkhir} kunciServer={p.kunciServer} bisaSimpan={bisaSimpanKunci()} />
        </Kartu>
        <Kartu judul="Pemakaian token, 30 hari terakhir" catatan="Biaya dilihat di platform DeepSeek.">
          {per.size ? (
            <div className="sc">
              <table>
                <thead><tr><th>Tanggal</th><th className="nu">Panggilan</th><th className="nu">Token masuk</th><th className="nu">Dari cache</th><th className="nu">Token keluar</th></tr></thead>
                <tbody>
                  {[...per].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([t, v]) => (
                    <tr key={t}><th>{t}</th><td className="nu">{nf(v.n)}</td><td className="nu">{nf(v.masuk)}</td><td className="nu">{nf(v.cache)}</td><td className="nu">{nf(v.keluar)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mk">Belum ada pemakaian.</p>
          )}
        </Kartu>
      </div>
    </>
  );
}
