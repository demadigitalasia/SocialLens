import Link from "next/link";
import { Area, Donat, Kartu, Kolom, Legenda, Lolipop, Peta, Tabel, Tumpuk, Ukur, warna } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { nf, pc, sum, tgl } from "@/lib/format";
import { aktif, pengikut } from "@/lib/hitung/akun";

export const metadata = { title: "Beranda | SocialLens" };

const JW = ["00–03", "03–06", "06–09", "09–12", "12–15", "15–18", "18–21", "21–24"];
const HW = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const BT: [string, number, number][] = [["≤ 7 hari", 0, 7], ["8–30 hari", 8, 30], ["31–90 hari", 31, 90], ["91–365 hari", 91, 365], ["> 1 tahun", 366, 1e9]];

export default async function Beranda() {
  const { D, A, U, P, NT, NN, tertib, tutup, nb, kf } = await ambilData();
  const os = pengikut(A);
  const big = A.filter((r) => r.st === 2 && (r.fol ?? 0) >= 1000);
  void big;
  const bl = A.filter((r) => r.balai);
  const dk = A.filter((r) => r.u === "DUKCAPIL" && r.st === 3);
  const lama = A.find((r) => r.p === "X" && r.h === "Kemendagri_RI");
  const mx = Math.max(...U.map((u) => A.filter((r) => r.u === u).length + NT(D.non.find((n) => n.u === u)!)));
  const T = [
    [`Konfirmasi ${kf.length} akun Official ke unitnya`, `Akun ini memegang ${pc(pengikut(kf), os)} pengikut, tetapi kepemilikannya belum dipastikan.`, "/official/konfirmasi"],
    NN && [`Tinjau ${nf(NN - tutup)} akun Persona`, "Bekukan akun anonim, lalu putuskan penutupannya bersama Inspektorat dan bagian hukum.", "/persona/penertiban"],
    lama && lama.st === 2 && ["Alihkan pengikut Kemendagri_RI di X", `${nf(lama.fol ?? 0)} pengikut berada di akun yang berhenti sejak ${tgl(lama.last)}.`, `/official/profil/${lama.id}`],
    bl.length && [`Gabungkan ${bl.length} akun kecil balai BPSDM`, `Seluruhnya hanya punya ${nf(pengikut(bl))} pengikut. Cukup satu akun per balai.`, "/official?u=BPSDM&p=Instagram"],
    dk.length && [`Tutup atau isi ${dk.length} akun kosong Dukcapil`, "Pusatkan isi di akun utama tiap platform.", "/official?u=DUKCAPIL&t=3"],
  ].filter(Boolean) as string[][];

  const wk = P.filter((p) => D.waktu[p]);
  const jam = JW.map((_, j) => sum(wk, (p) => sum(D.waktu[p], (h) => h[j])));
  const hari: [string, number][] = HW.map((h, i) => [h, sum(wk, (p) => sum(D.waktu[p][i], (x) => x))]);
  const fp: [string, number, string][] = P.map((p) => [p, pengikut(A.filter((r) => r.p === p)), warna(P, p)]);
  const tf = sum(fp, (x) => x[1]);
  const top = [...A].sort((a, b) => (b.fol ?? 0) - (a.fol ?? 0)).slice(0, 8);
  const pk = jam.indexOf(Math.max(...jam));
  const hk = [...hari].sort((a, b) => b[1] - a[1])[0];
  const fu: [string, number, string][] = U.map((u) => [u, pengikut(A.filter((r) => r.u === u)), "/official?u=" + u]);
  const bt: [string, number][] = BT.map(([l, x, y]) => [l, A.filter((r) => r.d !== null && r.d >= x && r.d <= y).length]);
  const belumTinjau = D.tertib.filter((r) => r.st === "Belum ditinjau").length;
  const unitPersona = D.non.filter((r) => NT(r)).length;
  const terbesar = [...fp].sort((a, b) => b[1] - a[1])[0][0];

  return (
    <>
      <Kepala judul="Beranda" sub="Gabungan analisis akun Official dan Persona di 12 unit dan 5 platform." />
      <div className="g">
        <section className="c c6 hero">
          <div><p>Total pengikut akun Official</p><b>{nf(os)}</b></div>
          <div className="hs">
            <Link href="/official"><strong>{nf(A.length)}</strong>akun Official</Link>
            <Link href="/official/konfirmasi"><strong>{nf(kf.length)}</strong>perlu konfirmasi</Link>
            <Link href="/official/analisis"><strong>{pc(pengikut(A.filter((r) => r.st === 2)), os)}</strong>di akun berhenti</Link>
          </div>
        </section>
        <section className="c c3">
          <h3>Official aktif</h3>
          <Ukur n={aktif(A)} t={A.length} sub={`${aktif(A)} dari ${A.length} akun`} />
          <p className="mu" style={{ textAlign: "center", fontSize: 13, marginTop: 10 }}>{pc(aktif(nb), nb.length)} tanpa akun kecil balai</p>
        </section>
        <section className="c c3 k">
          <span className="nf">Akun Persona</span><b>{nf(NN)}</b><small>di {unitPersona} unit</small>
          <dl className="rk"><dt>Sudah ditutup</dt><dd>{nf(tutup)}</dd><dt>Unit belum ditinjau</dt><dd>{belumTinjau}</dd></dl>
        </section>
        <Kartu c="c5" judul="Pengikut per platform" catatan="Bagian tiap platform dari total pengikut Official.">
          <div className="dw">
            <Donat a={fp} total={tf} tengah={<><b>{pc(Math.max(...fp.map((x) => x[1])), tf)}</b><small>{terbesar}</small></>} />
            <div className="dl">
              {fp.map(([p, v, x]) => (
                <Link key={p} href={`/official?p=${p}`}><i style={{ ["--x" as string]: x }} /><span>{p}</span><em>{nf(v)}</em><small>{pc(v, tf)}</small></Link>
              ))}
            </div>
          </div>
        </Kartu>
        <Kartu c="c7" judul="Jam unggah" catatan={`Paling ramai pukul ${JW[pk]}. Jumlah posting dalam sampel ${wk.join(", ")}.`}>
          <Area L={JW} v={jam} sat="posting" />
        </Kartu>
        <Kartu c="c6" judul="Tindakan prioritas" catatan="Urut dari yang paling mendesak.">
          <ol className="to">{T.map(([a, b, h]) => <li key={h}><b><Link href={h}>{a}</Link></b>{b}</li>)}</ol>
        </Kartu>
        <Kartu c="c6" judul="Akun Official dengan pengikut terbanyak" catatan={`Lima akun teratas memegang ${pc(sum(top.slice(0, 5), (r) => r.fol), os)} pengikut. Warna menunjukkan platform.`}>
          <Lolipop a={top} mx={top[0].fol ?? 1} P={P} />
        </Kartu>
        <Kartu c="c8" judul="Pengikut per unit" catatan="Luas kotak sebanding dengan jumlah pengikut Official. Klik untuk melihat akunnya."><Peta a={fu} /></Kartu>
        <Kartu c="c4" judul="Hari unggah" catatan={`Terbanyak pada hari ${hk[0]}. Sampel yang sama dengan jam unggah.`}>
          <Kolom a={hari.map(([h, v]) => [h.slice(0, 3), v])} sat="posting" w="var(--b)" />
        </Kartu>
        <Kartu c="c6" judul="Status akun per platform" catatan="Angka di kanan adalah persentase akun aktif.">
          <Legenda />
          {P.map((p) => {
            const b = A.filter((r) => r.p === p);
            return <div className="ps" key={p}><span>{p}</span><Tumpuk a={b} /><em>{pc(aktif(b), b.length)}</em></div>;
          })}
        </Kartu>
        <Kartu c="c6" judul="Posting terakhir" catatan={`Jumlah akun menurut jarak dari posting terakhir. ${A.filter((r) => r.d === null).length} akun tanpa tanggal tidak ikut.`}>
          <Kolom a={bt} sat="akun" w="var(--b)" />
        </Kartu>
        <Kartu judul="Kedua klaster per unit" catatan="Klik nama unit untuk melihat akun Official.">
          <div className="lg"><span><i />Official</span><span><i style={{ background: "var(--o)" }} />Persona</span></div>
          <Tabel kepala={["Unit", "Jumlah akun", { nu: "Official" }, { nu: "Persona" }, { nu: "Official aktif" }, { nu: "Pengikut Official" }, { nu: "Perlu konfirmasi" }, "Peninjauan Persona"]}>
            {U.map((u) => {
              const a = A.filter((r) => r.u === u);
              const n = NT(D.non.find((x) => x.u === u)!);
              return (
                <tr key={u}>
                  <th><Link href={`/official?u=${u}`}>{u}</Link></th>
                  <td style={{ width: "24%" }}>
                    <div className="sk" style={{ width: `${((a.length + n) / mx) * 100}%`, minWidth: 8 }}>
                      <i style={{ flex: `${a.length} 1 0`, background: "var(--b)" }} data-tip={`${u}, Official: ${a.length}`} />
                      {n ? <i style={{ flex: `${n} 1 0`, background: "var(--o)" }} data-tip={`${u}, Persona: ${n}`} /> : null}
                    </div>
                  </td>
                  <td className="nu">{a.length}</td><td className="nu">{nf(n)}</td>
                  <td className="nu">{aktif(a)} dari {a.length}</td><td className="nu">{nf(pengikut(a))}</td>
                  <td className="nu">{a.filter((r) => r.v).length}</td><td>{tertib[u].st}</td>
                </tr>
              );
            })}
          </Tabel>
        </Kartu>
      </div>
    </>
  );
}
