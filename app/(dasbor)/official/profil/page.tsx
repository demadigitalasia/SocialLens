import Link from "next/link";
import { Status, warna } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { Kosong } from "@/components/kosong";
import { ambilData } from "@/lib/data";
import { ada, nf } from "@/lib/format";

export const metadata = { title: "Profil akun | SocialLens" };

type Gaya = React.CSSProperties & Record<`--${string}`, string>;

/** Daftar akun Official per platform; klik kartu untuk membuka profilnya. */
export default async function Profil({ searchParams }: { searchParams: Promise<{ p?: string; u?: string }> }) {
  const { A, P, U } = await ambilData();
  const q = await searchParams;
  const p = q.p && P.includes(q.p) ? q.p : "";
  const u = q.u && U.includes(q.u) ? q.u : "";
  const diPlatform = A.filter((r) => !p || r.p === p);
  const a = diPlatform.filter((r) => !u || r.u === u).sort((x, y) => (y.fol ?? -1) - (x.fol ?? -1));
  const mx = Math.max(1, ...a.map((r) => r.fol ?? 0));
  const unitAda = U.filter((z) => diPlatform.some((r) => r.u === z));
  const href = (x: { p?: string; u?: string }) => {
    const s = new URLSearchParams();
    if (x.p) s.set("p", x.p);
    if (x.u) s.set("u", x.u);
    const t = s.toString();
    return t ? `/official/profil?${t}` : "/official/profil";
  };
  const aktif = a.filter((r) => r.st === 0).length;

  return (
    <>
      <Kepala
        judul={p ? `Profil akun · ${p}` : "Profil akun"}
        sub={`${nf(a.length)} akun Official${p ? ` di ${p}` : ""}${u ? `, unit ${u}` : ""}; ${nf(aktif)} aktif. Klik kartu untuk membuka profilnya.`}
      />
      <nav className="pf-tab" aria-label="Platform">
        <Link href={href({ u })} aria-current={!p ? "page" : undefined}>Semua<small>{nf(A.filter((r) => !u || r.u === u).length)}</small></Link>
        {P.map((x) => {
          const n = A.filter((r) => r.p === x && (!u || r.u === u)).length;
          return n ? (
            <Link key={x} href={href({ p: x, u })} aria-current={p === x ? "page" : undefined} style={{ "--x": warna(P, x) } as Gaya}>
              <i aria-hidden="true" />{x}<small>{nf(n)}</small>
            </Link>
          ) : null;
        })}
      </nav>
      {unitAda.length > 1 ? (
        <nav className="pf-unit" aria-label="Unit">
          <Link href={href({ p })} aria-current={!u ? "page" : undefined}>Semua unit</Link>
          {unitAda.map((z) => <Link key={z} href={href({ p, u: z })} aria-current={u === z ? "page" : undefined}>{z}</Link>)}
        </nav>
      ) : null}
      {a.length ? (
        <ul className="pf-grid">
          {a.map((r, i) => (
            <li key={r.id}>
              <Link href={`/official/profil/${r.id}?p=${encodeURIComponent(r.p)}`} className="pf-k" style={{ "--x": warna(P, r.p), "--w": `${((r.fol ?? 0) / mx) * 100}%` } as Gaya}>
                <span className="pf-av" aria-hidden="true">{r.h.replace(/^@/, "").slice(0, 1).toUpperCase()}</span>
                <span className="pf-id">
                  <b>{r.h}</b>
                  <small>{p ? "" : `${r.p} · `}{r.u}{r.s ? ` · ${r.s}` : ""}</small>
                </span>
                <q aria-label={`Peringkat ${i + 1}`}>{i + 1}</q>
                <span className="pf-ns">
                  <span className="pf-n">
                    <strong>{ada(r.fol) ? nf(r.fol!) : "–"}</strong>
                    <small>pengikut</small>
                  </span>
                  <span className="pf-n">
                    <strong>{ada(r.p30) ? nf(r.p30!) : "–"}</strong>
                    <small>posting 30 hari</small>
                  </span>
                </span>
                <Status st={r.st} />
                <u aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="c">
          <Kosong jenis="cari" judul="Tidak ada akun untuk pilihan ini">Pilih platform atau unit lain.</Kosong>
        </section>
      )}
    </>
  );
}
