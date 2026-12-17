import Link from "next/link";
import { Kepala } from "@/components/kepala";
import { Saringan } from "@/components/saringan";
import { Plat, Tabel } from "@/components/grafik/dasar";
import { ambilData } from "@/lib/data";
import { ada, nf } from "@/lib/format";
import { tautan } from "@/lib/hitung/akun";
import { bacaSaringPersona, QL, saringPersona } from "@/lib/saring";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "List akun Persona | SocialLens" };
const N = 100;
const H: [string, string, number?][] = [["h", "Nama akun"], ["p", "Platform"], ["u", "Unit / bagian"], ["f", "Pengikut", 1], ["g", "Mengikuti", 1], ["n", "Posting", 1], ["z", "Posting terakhir"], ["e", "Email"], ["c", "PIC"], ["q", "Catatan"]];

export default async function DaftarPersona({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { PS, U, P } = await ambilData();
  const F = bacaSaringPersona(sp, P);
  const v = saringPersona(PS, F);
  const halaman = Math.max(1, Math.ceil(v.length / N));
  const pg = Math.min(F.h, halaman);
  const a = v.slice((pg - 1) * N, pg * N);
  const adaM = v.some((r) => ada(r.f));
  const kolom = H.filter((h) => adaM || !["f", "g", "n", "z"].includes(h[0]));

  const L = PS.length;
  const uniq = new Set(PS.map((r) => r.p + "|" + (r.h ? r.h.trim().toLowerCase() : "e:" + r.e.trim().toLowerCase()))).size;
  const kosong = PS.filter((r) => !r.h).length;
  const dua = PS.filter((r) => r.q.includes("dua"));
  const dupAkun = new Set(dua.map((r) => r.p + "|" + r.h.toLowerCase())).size;
  const qopt = Object.keys(QL).filter((k) => PS.some((r) => r.q.includes(k as never)));

  const kueri = (o: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const n of ["q", "u", "p", "c"] as const) if (F[n]) q.set(n, F[n]);
    q.set("s", F.s); q.set("d", String(F.d));
    for (const [k, x] of Object.entries(o)) q.set(k, x);
    return "/persona/daftar?" + q;
  };
  const ekspor = "/api/ekspor/persona?" + new URLSearchParams(Object.entries(sp).filter(([k, x]) => typeof x === "string" && k !== "h") as [string, string][]);
  const dash = <span className="mu">-</span>;

  return (
    <>
      <Kepala
        judul={"List akun Persona" + (F.p ? " · " + F.p : "")}
        sub={`${nf(L)} baris; ${nf(uniq)} akun unik. ${nf(dua.length)} baris (${nf(dupAkun)} akun) tercatat di dua unit dan ${nf(kosong)} baris tanpa nama akun. Termasuk email dan PIC dari Google Sheets; jangan dibagikan ke luar.`}
        ekspor={ekspor}
      />
      <Saringan
        bidang={[
          { nama: "q", jenis: "cari", label: "Cari akun", placeholder: "Cari nama akun, email, bagian, atau PIC" },
          { nama: "u", jenis: "pilih", label: "Semua unit", pilihan: U.map((u) => [u, u]) },
          { nama: "p", jenis: "pilih", label: "Semua platform", pilihan: P.map((p) => [p, p]) },
          { nama: "c", jenis: "pilih", label: "Semua catatan", pilihan: qopt.map((k) => [k, QL[k]]) },
        ]}
      />
      <section className="c">
        {v.length ? <p className="no" role="status">{`${nf(v.length)} dari ${nf(L)} baris cocok.`}</p> : <Kosong jenis="cari" judul="Tidak ada akun yang cocok">Longgarkan atau hapus saringannya.</Kosong>}
        {v.length ? <Tabel
          kelas="pw"
          kepala={kolom.map(([k, t, z]) => {
            const b = <Link key={k} href={kueri({ s: k, d: String(F.s === k ? -F.d : 1) })} scroll={false} style={{ color: "inherit", textDecoration: "none" }}>{t}{F.s === k ? (F.d > 0 ? " ↑" : " ↓") : ""}</Link>;
            return z ? { nu: b } : b;
          })}
        >
          {a.map((r, i) => {
            const lk = tautan(r);
            const note = [r.q.filter((k) => k !== "kosong" && k !== "noemail").map((k) => QL[k]).join(", "), r.k].filter(Boolean);
            const n = (k: "f" | "g" | "n") => (ada(r[k]) ? <td className="nu">{nf(r[k] as number)}</td> : <td className="nu">{dash}</td>);
            return (
              <tr key={i}>
                <td>{r.h ? lk ? <a href={lk} target="_blank" rel="noopener noreferrer">{r.h}</a> : r.h : <span className="mu">Tanpa nama akun</span>}</td>
                <td><Plat p={r.p} P={P} /></td>
                <td>{r.u}{r.s ? <><br /><span className="mu">{r.s}</span></> : null}</td>
                {adaM ? <>{n("f")}{n("g")}{n("n")}<td>{dash}</td></> : null}
                <td>{r.e || dash}</td>
                <td>{r.c || dash}</td>
                <td>{note.length ? note.map((x, j) => <span key={j}>{j ? <br /> : null}{x}</span>) : dash}</td>
              </tr>
            );
          })}
        </Tabel> : null}
        <div className="pager">
          <span className="mu">{v.length ? `${nf((pg - 1) * N + 1)}–${nf(Math.min(v.length, pg * N))} dari ${nf(v.length)} akun` : "0 akun"}</span>
          <div className="bt">
            {pg > 1 ? <Link href={kueri({ h: String(pg - 1) })} scroll={false}><button type="button">Sebelumnya</button></Link> : <button type="button" disabled>Sebelumnya</button>}
            {pg < halaman ? <Link href={kueri({ h: String(pg + 1) })} scroll={false}><button type="button">Berikutnya</button></Link> : <button type="button" disabled>Berikutnya</button>}
          </div>
        </div>
      </section>
    </>
  );
}
