import Image from "next/image";
import Link from "next/link";
import { ArrowRightLeft, BadgeCheck, Combine, FileX2, ShieldAlert } from "lucide-react";
import { Donat, Kartu, PilTertib, Legenda, Lolipop, Peta, Tabel, Tumpuk, Ukur, warna } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { PetaWaktu } from "@/components/grafik/waktu";
import { ambilData } from "@/lib/data";
import { nf, pc, sum, tgl } from "@/lib/format";
import { STATUS, aktif, pengikut } from "@/lib/hitung/akun";

export const metadata = { title: "Beranda | SocialLens" };

const JW = ["00–03", "03–06", "06–09", "09–12", "12–15", "15–18", "18–21", "21–24"];
const HW = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
// Rentang hari sejak posting terakhir; warna dari segar (hijau) ke lama (merah).
const BT: [string, number, number, string][] = [
  ["≤ 7 hari", 0, 7, "var(--c0)"], ["8–30 hari", 8, 30, "color-mix(in srgb,var(--c0) 55%,#fff)"], ["31–90 hari", 31, 90, "var(--c1)"],
  ["91–365 hari", 91, 365, "color-mix(in srgb,var(--c2) 60%,#fff)"], ["> 1 tahun", 366, 1e9, "var(--c2)"],
];
const TINGKAT = { 1: "Mendesak", 2: "Penting", 3: "Perapian" } as const;

export default async function Beranda() {
  const { D, A, U, P, NT, NN, tertib, tutup, nb, kf } = await ambilData();
  const os = pengikut(A);
  const bl = A.filter((r) => r.balai);
  const dk = A.filter((r) => r.u === "DUKCAPIL" && r.st === 3);
  const lama = A.find((r) => r.p === "X" && r.h === "Kemendagri_RI");
  const mx = Math.max(...U.map((u) => A.filter((r) => r.u === u).length + NT(D.non.find((n) => n.u === u)!)));
  type Tindakan = [string, string, string, 1 | 2 | 3, typeof BadgeCheck];
  const T = [
    kf.length && [`Konfirmasi ${kf.length} akun Official ke unitnya`, `Akun ini memegang ${pc(pengikut(kf), os)} pengikut, tetapi kepemilikannya belum dipastikan.`, "/official/konfirmasi", 1, BadgeCheck],
    NN && [`Tinjau ${nf(NN - tutup)} akun Persona`, "Bekukan akun anonim, lalu putuskan penutupannya bersama Inspektorat dan bagian hukum.", "/persona/penertiban", 1, ShieldAlert],
    lama && lama.st === 2 && ["Alihkan pengikut Kemendagri_RI di X", `${nf(lama.fol ?? 0)} pengikut berada di akun yang berhenti sejak ${tgl(lama.last)}.`, `/official/profil/${lama.id}`, 2, ArrowRightLeft],
    bl.length && [`Gabungkan ${bl.length} akun kecil balai BPSDM`, `Seluruhnya hanya punya ${nf(pengikut(bl))} pengikut. Cukup satu akun per balai.`, "/official?u=BPSDM&p=Instagram", 3, Combine],
    dk.length && [`Tutup atau isi ${dk.length} akun kosong Dukcapil`, "Pusatkan isi di akun utama tiap platform.", "/official?u=DUKCAPIL&t=3", 3, FileX2],
  ].filter(Boolean) as Tindakan[];

  const wk = P.filter((p) => D.waktu[p]);
  // Hari × rentang jam, dijumlah dari semua platform yang punya sampel waktu unggah.
  const sel = HW.map((_, i) => JW.map((_, j) => sum(wk, (p) => D.waktu[p][i][j])));
  const jam = JW.map((_, j) => sum(sel, (r) => r[j]));
  const hari: [string, number][] = HW.map((h, i) => [h, sum(sel[i], (x) => x)]);
  const fp: [string, number, string][] = P.map((p) => [p, pengikut(A.filter((r) => r.p === p)), warna(P, p)]);
  const tf = sum(fp, (x) => x[1]);
  const top = [...A].sort((a, b) => (b.fol ?? 0) - (a.fol ?? 0)).slice(0, 8);
  const pk = jam.indexOf(Math.max(...jam));
  const hk = [...hari].sort((a, b) => b[1] - a[1])[0];
  const fu: [string, number, string][] = U.map((u) => [u, pengikut(A.filter((r) => r.u === u)), "/official?u=" + u]);
  const bt = BT.map(([l, x, y, w]) => [l, A.filter((r) => r.d !== null && r.d >= x && r.d <= y).length, w] as const);
  const btT = sum(bt, (b) => b[1]);
  const btM = Math.max(1, ...bt.map((b) => b[1]));
  const segar = bt[0][1] + bt[1][1];
  const berhenti = A.filter((r) => r.st === 2).length;
  const belumTinjau = D.tertib.filter((r) => r.st === "Belum ditinjau").length;
  const unitPersona = D.non.filter((r) => NT(r)).length;
  const terbesar = [...fp].sort((a, b) => b[1] - a[1])[0][0];
  // Pengikut menurut status akun: menunjukkan berapa banyak yang dipegang akun tidak aktif.
  const fs = STATUS.map((s, i): [string, number, string] => [s, pengikut(A.filter((r) => r.st === i)), `var(--c${i})`]).filter((x) => x[1]);
  const pu = D.non.map((r): [string, number] => [r.u, NT(r)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <>
      <Kepala judul="Beranda" sub="Gabungan analisis akun Official dan Persona di 12 unit dan 5 platform." />
      <div className="g">
        <section className="c c6 hero">
          <div><p>Total pengikut akun Official</p><b>{nf(os)}</b></div>
          <div className="hp" role="img" aria-label={"Pengikut menurut status akun: " + fs.map(([s, v]) => `${s} ${pc(v, os)}`).join(", ")}>
            <div>{fs.map(([s, v, x]) => <i key={s} style={{ flex: `${v} 1 0`, background: x }} data-tip={`Akun ${s.toLowerCase()}: ${nf(v)} pengikut (${pc(v, os)})`} />)}</div>
            <p>{fs.map(([s, v, x]) => <span key={s}><i style={{ background: x }} />{s} {v / os < 0.005 ? "<1%" : pc(v, os)}</span>)}</p>
          </div>
          <div className="hs">
            <Link href="/official"><strong>{nf(A.length)}</strong>akun Official</Link>
            <Link href="/official/konfirmasi"><strong>{nf(kf.length)}</strong>perlu konfirmasi</Link>
            <Link href="/official/analisis"><strong>{pc(pengikut(A.filter((r) => r.st === 2)), os)}</strong>di akun berhenti</Link>
          </div>
          <Image className="hero-hias" src="/gambar/hiasan/lensa-abstrak.png" alt="" width={1200} height={1200} sizes="180px" priority />
        </section>
        <section className="c c3 oa">
          <div className="ck"><h3>Official aktif</h3><Link className="ca" href="/official?t=0">Lihat <span aria-hidden="true">→</span></Link></div>
          <Ukur n={aktif(A)} t={A.length} sub={`${aktif(A)} dari ${A.length} akun`} />
          <div className="oa-x">
            <span data-tip={`Bila ${bl.length} akun kecil balai tidak dihitung: ${aktif(nb)} dari ${nb.length} akun aktif`}><b>{pc(aktif(nb), nb.length)}</b>tanpa akun balai</span>
            <Link href="/official?t=2" data-tip="Akun yang berhenti memposting"><b>{berhenti}</b>akun berhenti</Link>
          </div>
        </section>
        <section className="c c3 k apr">
          <div className="apr-h"><span className="nf">Akun Persona</span><Link className="ca" href="/persona">Ringkasan <span aria-hidden="true">→</span></Link></div>
          <b>{nf(NN)}</b><small>di {unitPersona} unit · terbanyak:</small>
          <div className="pu">
            {pu.map(([u, n], i) => (
              <Link key={u} href={`/persona/unit/${u}`} data-tip={`${u}: ${nf(n)} akun Persona`}>
                <span><q>{i + 1}</q>{u}</span><i><u style={{ width: `${(n / pu[0][1]) * 100}%` }} /></i><em>{nf(n)}</em>
              </Link>
            ))}
          </div>
          <div className="apr-st">
            <Link href="/persona/penertiban" data-nol={tutup ? undefined : ""}><b>{nf(tutup)}</b>sudah ditutup</Link>
            <Link href="/persona/penertiban" data-waspada={belumTinjau ? "" : undefined}><b>{belumTinjau}</b>unit belum ditinjau</Link>
          </div>
        </section>
        <Kartu c="c5" judul="Pengikut per platform" catatan="Bagian tiap platform dari total pengikut Official." aksi={["Analisis", "/official/analisis"]}>
          <div className="dw">
            <Donat a={fp} total={tf} tengah={<><b>{pc(Math.max(...fp.map((x) => x[1])), tf)}</b><small>{terbesar}</small></>} />
            <div className="dl">
              {fp.map(([p, v, x]) => (
                <Link key={p} href={`/official?p=${p}`} style={{ ["--x" as string]: x }}><i /><span>{p}</span><em>{nf(v)}</em><small>{pc(v, tf)}</small><u style={{ width: `${(v / Math.max(...fp.map((z) => z[1]))) * 100}%` }} /></Link>
              ))}
            </div>
          </div>
          <p className="dw-t"><span>Total pengikut</span><b>{nf(tf)}</b></p>
        </Kartu>
        <Kartu c="c7" judul="Waktu unggah" catatan={`Paling ramai hari ${hk[0]}, pukul ${JW[pk]}. Sampel posting ${wk.join(", ")}.`}>
          <PetaWaktu hari={HW} jam={JW} v={sel} />
        </Kartu>
        <Kartu c="c6" judul="Tindakan prioritas" catatan="Urut dari yang paling mendesak.">
          <ol className="tp">
            {T.map(([a, b, h, l, Ikon]) => (
              <li key={h} data-l={l}>
                <Link href={h}>
                  <span className="tp-i"><Ikon aria-hidden="true" /></span>
                  <span className="tp-t"><b>{a}</b><span>{b}</span></span>
                  <em>{TINGKAT[l]}</em>
                </Link>
              </li>
            ))}
          </ol>
        </Kartu>
        <Kartu c="c6" judul="Akun Official dengan pengikut terbanyak" catatan={`Lima akun teratas memegang ${pc(sum(top.slice(0, 5), (r) => r.fol), os)} pengikut. Warna menunjukkan platform.`} aksi={["Semua akun", "/official"]}>
          <Lolipop a={top} mx={top[0].fol ?? 1} P={P} garis={5} />
        </Kartu>
        <Kartu judul="Pengikut per unit" catatan="Luas kotak sebanding dengan jumlah pengikut Official. Klik untuk melihat akunnya."><Peta a={fu} /></Kartu>
        <Kartu c="c7" judul="Status akun per platform" catatan="Persentase di kanan adalah bagian akun yang aktif. Klik platform untuk melihat akunnya.">
          <Legenda />
          <div className="psw">
            {P.map((p) => {
              const b = A.filter((r) => r.p === p);
              const k = b.length ? aktif(b) / b.length : 0;
              return (
                <Link className="ps" key={p} href={`/official?p=${p}`} style={{ ["--x" as string]: warna(P, p) }}>
                  <span><i />{p}<small>{b.length} akun</small></span>
                  <Tumpuk a={b} />
                  <em data-l={k >= 0.6 ? 0 : k >= 0.4 ? 1 : 2}>{pc(aktif(b), b.length)}</em>
                </Link>
              );
            })}
          </div>
        </Kartu>
        <Kartu c="c5" judul="Posting terakhir" catatan={`Jumlah akun menurut jarak dari posting terakhir. ${A.filter((r) => r.d === null).length} akun tanpa tanggal tidak ikut.`}>
          <div className="pb-r">
            <span data-l="0"><b>{pc(segar, btT)}</b>memposting dalam 30 hari</span>
            <span data-l="2"><b>{bt[4][1]}</b>akun diam lebih dari setahun</span>
          </div>
          <div className="pb">
            {bt.map(([l, v, w]) => (
              <div key={l} data-tip={`${l}: ${nf(v)} akun (${pc(v, btT)})`} style={{ ["--x" as string]: w }}>
                <b>{nf(v)}</b><small>{pc(v, btT)}</small>
                <u style={{ height: `${Math.max(2, (v / btM) * 100)}%` }} />
                <span>{l}</span>
              </div>
            ))}
          </div>
        </Kartu>
        <Kartu judul="Kedua klaster per unit" catatan="Klik nama unit untuk melihat akun Official, atau angka Persona untuk rincian unitnya.">
          <div className="lg"><span><i />Official</span><span><i style={{ background: "var(--o)" }} />Persona</span></div>
          <Tabel kepala={["Unit", "Jumlah akun", { nu: "Official" }, { nu: "Persona" }, { nu: "Official aktif" }, { nu: "Pengikut Official" }, { nu: "Perlu konfirmasi" }, "Peninjauan Persona"]}>
            {U.map((u) => {
              const a = A.filter((r) => r.u === u);
              const n = NT(D.non.find((x) => x.u === u)!);
              const v = a.filter((r) => r.v).length;
              return (
                <tr key={u}>
                  <th><Link href={`/official?u=${u}`} className="kk-u">{u}</Link></th>
                  <td className="kk-b">
                    <div className="sk" style={{ width: `${((a.length + n) / mx) * 100}%`, minWidth: 8 }}>
                      <i style={{ flex: `${a.length} 1 0`, background: "var(--b)" }} data-tip={`${u}, Official: ${a.length}`} />
                      {n ? <i style={{ flex: `${n} 1 0`, background: "var(--o)" }} data-tip={`${u}, Persona: ${n}`} /> : null}
                    </div>
                  </td>
                  <td className="nu">{a.length}</td>
                  <td className="nu">{n ? <Link href={`/persona/unit/${u}`} className="kk-n">{nf(n)}</Link> : <span className="kk-0">0</span>}</td>
                  <td className="nu">
                    <span className="kk-a" data-tip={`${aktif(a)} dari ${a.length} akun aktif (${pc(aktif(a), a.length)})`}>
                      <i><u style={{ width: pc(aktif(a), a.length).replace("-", "0%") }} /></i>{aktif(a)}/{a.length}
                    </span>
                  </td>
                  <td className="nu">{nf(pengikut(a))}</td>
                  <td className="nu">{v ? <span className="kk-v">{v}</span> : <span className="kk-0">0</span>}</td>
                  <td><PilTertib st={tertib[u].st} /></td>
                </tr>
              );
            })}
            <tr className="kk-t">
              <th>Total</th>
              <td />
              <td className="nu">{nf(A.length)}</td><td className="nu">{nf(NN)}</td>
              <td className="nu">{aktif(A)}/{A.length}</td><td className="nu">{nf(os)}</td>
              <td className="nu">{kf.length}</td><td>{belumTinjau} belum ditinjau</td>
            </tr>
          </Tabel>
        </Kartu>
      </div>
    </>
  );
}
