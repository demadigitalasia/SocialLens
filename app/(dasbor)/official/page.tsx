import Link from "next/link";
import { Kepala } from "@/components/kepala";
import { Saringan } from "@/components/saringan";
import { Plat, Status, Tabel } from "@/components/grafik/dasar";
import { ambilData } from "@/lib/data";
import { tgl, v0 } from "@/lib/format";
import { STATUS } from "@/lib/hitung/akun";
import { bacaSaringOfficial, KOLOM_OFFICIAL, saringOfficial } from "@/lib/saring";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "List akun Official | SocialLens" };

export default async function ListOfficial({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { A, U, P } = await ambilData();
  const F = bacaSaringOfficial(sp);
  const v = saringOfficial(A, F);
  const href = (k: string) => {
    const q = new URLSearchParams();
    for (const n of ["q", "u", "p", "t"] as const) if (F[n]) q.set(n, F[n]);
    q.set("s", k);
    q.set("d", String(F.s === k ? -F.d : ["n", "fol", "int", "last", "e"].includes(k) ? -1 : 1));
    return "/official?" + q;
  };
  const ekspor = "/api/ekspor/official?" + new URLSearchParams(Object.entries(sp).filter(([, x]) => typeof x === "string") as [string, string][]);

  return (
    <>
      <Kepala judul="List akun Official" sub="Semua akun Official beserta status dan tindak lanjutnya." ekspor={ekspor} />
      <Saringan
        bidang={[
          { nama: "q", jenis: "cari", label: "Cari akun", placeholder: "Cari nama akun, bagian, atau PIC" },
          { nama: "u", jenis: "pilih", label: "Semua unit", pilihan: U.map((u) => [u, u]) },
          { nama: "p", jenis: "pilih", label: "Semua platform", pilihan: P.map((p) => [p, p]) },
          { nama: "t", jenis: "pilih", label: "Semua status", pilihan: STATUS.map((s, i) => [String(i), s]) },
        ]}
      />
      <section className="c">
        <p className="no" role="status">{v.length} dari {A.length} akun. Klik nama akun untuk membuka profilnya.</p>
        {v.length ? (
          <Tabel
            kepala={KOLOM_OFFICIAL.map(([k, t, n]) => {
              const b = <Link href={href(k)} key={k} scroll={false} style={{ color: "inherit", textDecoration: "none" }}>{t}{F.s === k ? (F.d > 0 ? " ↑" : " ↓") : ""}</Link>;
              return n ? { nu: b } : b;
            })}
          >
            {v.map((r) => (
              <tr key={r.id}>
                <th><Link href={`/official/profil/${r.id}`}>{r.h}</Link>{r.v ? <small className="pk">Perlu konfirmasi</small> : null}</th>
                <td><Plat p={r.p} P={P} /></td>
                <td>{r.u}{r.s ? <><br /><small className="mu">{r.s}</small></> : null}</td>
                <td><Status st={r.st} /></td>
                <td className="st">{r.last ? tgl(r.last) : ""}</td>
                <td className="nu">{v0(r.n)}</td><td className="nu">{v0(r.fol)}</td><td className="nu">{v0(r.int)}</td>
                <td>{r.c}</td><td>{r.e ? "Tercatat" : ""}</td><td className="tl">{r.todo}</td>
              </tr>
            ))}
          </Tabel>
        ) : (
          <Kosong jenis="cari" judul="Tidak ada akun yang cocok">Longgarkan atau hapus saringannya.</Kosong>
        )}
      </section>
    </>
  );
}
