import Link from "next/link";
import { Donat, Kartu, Kolom, Kpi, Legenda, Lolipop, Peta, Sebar, Tabel, Tumpuk, Ukur, warna } from "@/components/grafik/dasar";
import { PetaWaktu } from "@/components/grafik/waktu";
import { Kepala } from "@/components/kepala";
import { Saringan } from "@/components/saringan";
import { ambilData } from "@/lib/data";
import { ada, nf, pc, sum } from "@/lib/format";
import { aktif, pengikut, type Akun } from "@/lib/hitung/akun";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "Analisis akun Official | SocialLens" };

const JW = ["00–03", "03–06", "06–09", "09–12", "12–15", "15–18", "18–21", "21–24"];
const HW = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const BT: [string, number, number][] = [["≤ 7 hari", 0, 7], ["8–30 hari", 8, 30], ["31–90 hari", 31, 90], ["91–365 hari", 91, 365], ["> 1 tahun", 366, 1e9]];
// Catatan dari pemeriksaan sampel isi posting (16 Desember 2026). Nanti dikelola dari Admin.
const CT: Record<string, [string, string][]> = {
  Instagram: [["Posting balai hampir tanpa respons", "62 dari 123 posting balai yang diperiksa tidak mendapat suka maupun komentar."], ["Isi akun balai banyak yang kembar", "86 dari 123 posting memakai caption yang sama dengan akun balai lain."]],
  TikTok: [["Pengikut banyak belum tentu ditonton", "Median tayangan dukcapilkemendagri 436, sedangkan humas.ipdn 43.000."], ["itjen.kemendagri banyak menyalin", "16 dari 18 videonya memakai caption yang sama dengan akun lain."]],
  X: [["Tayangan akun utama kecil", "Median tayangan akun kemendagri 284 per posting, dari 92.000 pengikut."]],
  YouTube: [["Unggahan Fasker turun", "Dari 15 video pada 2024 menjadi 6 pada 2025 dan 3 pada 2026."]],
  Facebook: [["Dua akun di Google Sheets tidak terbaca", "ditjenbinaadwil tidak bisa dibuka, dan posting Protokol Kemendagri tidak terlihat tanpa login."]],
};

export default async function Analisis({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { D, A, U, P } = await ambilData();
  const Gu = U.includes(sp.u ?? "") ? sp.u! : "";
  const Gp = P.includes(sp.p ?? "") ? sp.p! : "";
  const a = A.filter((r) => (!Gu || r.u === Gu) && (!Gp || r.p === Gp));
  const n = a.filter((r) => !r.balai);
  const f = pengikut(a);
  const top = [...a].filter((r) => r.fol).sort((x, y) => (y.fol ?? 0) - (x.fol ?? 0)).slice(0, 10);
  const us = U.filter((u) => a.some((r) => r.u === u));
  const ps = P.filter((p) => a.some((r) => r.p === p));
  const W = Gp ? [Gp] : P;
  const wk = W.filter((p) => D.waktu[p]);
  const tf = sum(ps, (p) => pengikut(a.filter((r) => r.p === p)));
  const fp: [string, number, string][] = ps.map((p) => [p, pengikut(a.filter((r) => r.p === p)), warna(P, p)]);
  const dn = fp.filter((x) => x[1]).length > 1;
  const fu: [string, number, string][] = us.map((u) => [u, pengikut(a.filter((r) => r.u === u)), `/official?u=${u}${Gp ? "&p=" + Gp : ""}`]);
  const tm = fu.filter((x) => x[1]).length > 1;
  const sb = ps.map((p) => [p, a.filter((r) => r.p === p && (r.fol ?? 0) > 0 && ada(r.int))] as [string, Akun[]]).filter((x) => x[1].length);
  const tahanBerhenti = a.filter((r) => r.st === 2);
  const ct = W.flatMap((p) => (CT[p] ?? []).map(([x, y]) => [p, x, y] as const));

  const grup = (q: string[], ky: "u" | "p") => (
    <Tabel kepala={[ky === "u" ? "Unit" : "Platform", "Status", { nu: "Akun" }, { nu: "Aktif" }, { nu: "Pengikut" }]} kelas="">
      {q.map((x) => {
        const b = a.filter((r) => r[ky] === x);
        const qs = new URLSearchParams();
        const u = ky === "u" ? x : Gu, p = ky === "p" ? x : Gp;
        if (u) qs.set("u", u);
        if (p) qs.set("p", p);
        return (
          <tr key={x}>
            <th><Link href={`/official?${qs}`}>{x}</Link></th>
            <td style={{ width: "38%" }}><Tumpuk a={b} /></td>
            <td className="nu">{b.length}</td><td className="nu">{pc(aktif(b), b.length)}</td><td className="nu">{nf(pengikut(b))}</td>
          </tr>
        );
      })}
    </Tabel>
  );

  return (
    <>
      <Kepala judul="Analisis akun Official" sub="Keaktifan, pengikut, dan waktu unggah. Pilih unit atau platform untuk mempersempit." />
      <Saringan bidang={[
        { nama: "u", jenis: "pilih", label: "Semua unit", pilihan: U.map((u) => [u, u]) },
        { nama: "p", jenis: "pilih", label: "Semua platform", pilihan: P.map((p) => [p, p]) },
      ]} />
      {a.length ? (
        <div className="g">
          <section className="c c3">
            <h3>Akun aktif</h3>
            <Ukur n={aktif(a)} t={a.length} sub={`${aktif(a)} dari ${a.length} akun`} />
            {n.length && n.length < a.length ? <p className="mu" style={{ textAlign: "center", fontSize: 13, marginTop: 10 }}>{pc(aktif(n), n.length)} tanpa akun kecil balai</p> : null}
          </section>
          <Kpi judul="Akun" nilai={nf(a.length)} sub={`${a.filter((r) => r.v).length} perlu konfirmasi`} tambahan={<Tumpuk a={a} />} />
          <Kpi judul="Pengikut" nilai={nf(f)} sub={`${a.filter((r) => ada(r.fol)).length} akun terbaca`} />
          <Kpi judul="Pengikut di akun berhenti" nilai={pc(pengikut(tahanBerhenti), f)} sub={`${nf(pengikut(tahanBerhenti))} pengikut`} />
          {dn ? (
            <Kartu c="c5" judul="Pengikut per platform" catatan="Klik platform untuk melihat akunnya.">
              <div className="dw">
                <Donat a={fp} total={tf} tengah={<><b>{pc(Math.max(...fp.map((x) => x[1])), tf)}</b><small>{[...fp].sort((x, y) => y[1] - x[1])[0][0]}</small></>} />
                <div className="dl">
                  {fp.map(([p, v, x]) => (
                    <Link key={p} href={`/official?${new URLSearchParams({ ...(Gu ? { u: Gu } : {}), p })}`}><i style={{ ["--x" as string]: x }} /><span>{p}</span><em>{nf(v)}</em><small>{pc(v, tf)}</small></Link>
                  ))}
                </div>
              </div>
            </Kartu>
          ) : null}
          {ps.length < 2 ? null : <Kartu c={dn ? "c7" : ""} judul="Status per platform" catatan="Arahkan kursor ke batang untuk melihat jumlahnya."><Legenda />{grup(ps, "p")}</Kartu>}
          <Kartu c="c5" judul="Posting terakhir" catatan={`Jumlah akun menurut jarak dari posting terakhir. ${a.filter((r) => r.d === null).length} akun tanpa tanggal tidak ikut.`}>
            <Kolom a={BT.map(([l, x, y]) => [l, a.filter((r) => r.d !== null && r.d >= x && r.d <= y).length])} sat="akun" w="var(--b)" />
          </Kartu>
          <Kartu c="c7" judul="Pengikut terbanyak" catatan={`${top.length > 1 ? top.length + " akun teratas. " : ""}Warna menunjukkan platform.`}>
            {top.length ? <Lolipop a={top} mx={top[0].fol ?? 1} P={P} /> : "Tidak ada data pengikut."}
          </Kartu>
          {sb.length ? (
            <Kartu judul="Pengikut dan interaksi" catatan="Tiap titik satu akun. Mendatar: pengikut. Tegak: rata-rata interaksi per posting. Keduanya berskala kelipatan 10. Cara menghitung interaksi berbeda di tiap platform, jadi bandingkan hanya di dalam satu kotak.">
              <div className="sm">{sb.map(([p, q]) => <Sebar key={p} p={p} a={q} P={P} />)}</div>
            </Kartu>
          ) : null}
          {tm ? <Kartu judul="Pengikut per unit" catatan="Luas kotak sebanding dengan jumlah pengikut. Klik untuk melihat akunnya."><Peta a={fu} /></Kartu> : null}
          {us.length < 2 ? null : <Kartu judul="Status per unit" catatan="Klik nama unit untuk membuka daftarnya."><Legenda />{grup(us, "u")}</Kartu>}
          {wk.length ? (
            <Kartu c={ct.length ? "c7" : ""} judul="Waktu unggah" catatan={`Posting menurut hari dan jam, dari sampel ${wk.join(", ")}. Saringan unit tidak berlaku di sini.`}>
              <PetaWaktu hari={HW} jam={JW} v={HW.map((_, i) => JW.map((_, j) => sum(wk, (p) => D.waktu[p][i][j])))} />
            </Kartu>
          ) : null}
          {ct.length ? (
            <Kartu c={wk.length ? "c5" : ""} judul="Catatan isi" catatan="Dari sampel posting yang diperiksa 16 Desember 2026. Saringan unit tidak berlaku di sini.">
              <ul className="ci">
                {ct.map(([p, x, y]) => (
                  <li key={p + x} style={{ ["--x" as string]: warna(P, p) }}>
                    <small>{p}</small>
                    <b>{x}</b>
                    <span>{y}</span>
                  </li>
                ))}
              </ul>
            </Kartu>
          ) : null}
        </div>
      ) : (
        <section className="c"><Kosong judul="Tidak ada akun Official untuk pilihan ini">Pilih unit atau platform lain.</Kosong></section>
      )}
    </>
  );
}
