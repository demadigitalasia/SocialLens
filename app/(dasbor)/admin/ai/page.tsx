import { gte, ne, and } from "drizzle-orm";
import { Check, X } from "lucide-react";
import { Kartu, Kolom, Kpi } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { aiAktif, bacaPengaturan, bisaSimpanKunci, MODEL, PENANDA } from "@/lib/ai/pengaturan";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { aiPemakaian } from "@/lib/db/skema";
import { nf } from "@/lib/format";
import { FormAi } from "./form-ai";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "AI | SocialLens" };
const hari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const tglPendek = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" });
const sejak = (n: number) => new Date(Date.now() - n * 864e5);
/** n hari terakhir (termasuk hari ini), urut lama ke baru. */
const hariTerakhir = (n: number) => Array.from({ length: n }, (_, i) => sejak(n - 1 - i));

const DIKIRIM = ["Pertanyaan pengguna", "Hasil hitungan (angka dan ringkasan)", "Nama akun Official"];
const TIDAK = ["Email dan nama PIC", "Nama akun Persona", "Kata sandi dan data login"];

type Sehari = { n: number; masuk: number; cache: number; keluar: number };

export default async function Ai() {
  await wajibPeran("admin");
  const db = await ambilDb();
  const p = await bacaPengaturan(db);
  const baris = await db.select().from(aiPemakaian).where(and(ne(aiPemakaian.model, PENANDA), gte(aiPemakaian.waktu, sejak(30))));
  const per = new Map<string, Sehari>();
  for (const r of baris) {
    const k = hari.format(r.waktu);
    const t = per.get(k) ?? { n: 0, masuk: 0, cache: 0, keluar: 0 };
    per.set(k, { n: t.n + 1, masuk: t.masuk + r.tokenMasuk, cache: t.cache + r.tokenCache, keluar: t.keluar + r.tokenKeluar });
  }
  const tot = [...per.values()].reduce((a, v) => ({ n: a.n + v.n, masuk: a.masuk + v.masuk, cache: a.cache + v.cache, keluar: a.keluar + v.keluar }), { n: 0, masuk: 0, cache: 0, keluar: 0 });
  const seri = hariTerakhir(30).map((d): [string, number] => {
    const v = per.get(hari.format(d));
    return [tglPendek.format(d), v ? v.masuk + v.keluar : 0];
  });
  const aktif = aiAktif(p);

  return (
    <>
      <Kepala judul="AI" sub="Kunci DeepSeek, model, dan batas pemakaian untuk Tanya data dan ringkasan refresh." />
      <div className="g">
        <Kpi judul="Status" nilai={aktif ? "Aktif" : "Belum aktif"}
          sub={aktif ? "Tanya data siap dipakai" : !p.adaKunci ? "Kunci API belum diisi" : "Dimatikan di pengaturan"}
          tambahan={<p className="ai-st" data-aktif={aktif || undefined}><i aria-hidden="true" />{aktif ? "Tersambung ke DeepSeek" : "Tidak memanggil DeepSeek"}</p>} />
        <Kpi judul="Kunci API" nilai={p.empatAkhir ? `••••${p.empatAkhir}` : p.kunciServer ? "Dari server" : "Belum ada"}
          sub={p.empatAkhir ? "Tersimpan terenkripsi" : p.kunciServer ? "Variabel lingkungan server" : "Isi di formulir di bawah"} />
        <Kpi judul="Model" nilai={<code className="ai-md">{p.model}</code>} sub={`Batas ${nf(p.batas)} pertanyaan per pengguna per hari`} />
        <Kpi judul="Panggilan 30 hari" nilai={nf(tot.n)} sub={`${nf(tot.masuk + tot.keluar)} token, ${tot.masuk ? Math.round((tot.cache / tot.masuk) * 100) : 0}% masuk dari cache`} />

        <Kartu c="c7" judul="Pengaturan">
          <FormAi model={p.model} daftar={MODEL} batas={p.batas} nyala={p.nyala} empatAkhir={p.empatAkhir} kunciServer={p.kunciServer} bisaSimpan={bisaSimpanKunci()} />
        </Kartu>

        <Kartu c="c5" judul="Data yang dikirim ke DeepSeek" catatan="AI hanya memilih perhitungan dan merangkai jawaban; angkanya dihitung di server SocialLens.">
          <div className="ai-pv">
            <section>
              <h3>Dikirim</h3>
              <ul>{DIKIRIM.map((t) => <li key={t}><Check aria-hidden="true" />{t}</li>)}</ul>
            </section>
            <section data-tidak="">
              <h3>Tidak pernah dikirim</h3>
              <ul>{TIDAK.map((t) => <li key={t}><X aria-hidden="true" />{t}</li>)}</ul>
            </section>
          </div>
        </Kartu>

        <Kartu judul="Pemakaian token, 30 hari terakhir" catatan="Token masuk ditambah token keluar per hari. Biaya dilihat di platform DeepSeek.">
          {per.size ? (
            <>
              <div className="ai-gr"><Kolom a={seri} sat="token" w="var(--b)" /></div>
              <details className="ai-rc">
                <summary>Rincian per hari</summary>
                <div className="sc">
                  <table>
                    <thead><tr><th>Tanggal</th><th className="nu">Panggilan</th><th className="nu">Token masuk</th><th className="nu">Dari cache</th><th className="nu">Token keluar</th></tr></thead>
                    <tbody>
                      {[...per].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([t, v]) => (
                        <tr key={t}><th>{tglPendek.format(new Date(`${t}T12:00:00+07:00`))}</th><td className="nu">{nf(v.n)}</td><td className="nu">{nf(v.masuk)}</td><td className="nu">{nf(v.cache)}</td><td className="nu">{nf(v.keluar)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          ) : (
            <Kosong judul="Belum ada pemakaian" kecil>Grafik muncul setelah ada pertanyaan di Tanya data atau ringkasan refresh.</Kosong>
          )}
        </Kartu>
      </div>
    </>
  );
}
