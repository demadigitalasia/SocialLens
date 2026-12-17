import Link from "next/link";
import { Batang, Kartu, Kpi, PetaPanas, PilTertib } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { PilihNavigasi } from "@/components/pilih-navigasi";
import { ambilData } from "@/lib/data";
import { nf, pc, sum } from "@/lib/format";

const KR: [keyof import("@/lib/hitung/tipe").RekapUnit, string][] = [["dom", "Email domain tidak umum"], ["sama", "Email dipakai bersama"], ["dua", "Tercatat di dua unit"], ["kosong", "Tanpa nama akun"]];

export async function RincianUnit({ unit }: { unit?: string }) {
  const { D, A, P, NT, NN, tertib } = await ambilData();
  const q = D.non.filter(NT);
  const u = unit && q.some((r) => r.u === unit) ? unit : [...q].sort((a, b) => NT(b) - NT(a))[0].u;
  const r = q.find((z) => z.u === u)!;
  const n = NT(r);
  const t = tertib[u];
  const B = D.bagian.filter((b) => b.u === u);
  const nm = (b: { s: string }) => b.s || "Bagian tidak tercatat";
  const ps = P.map((p, i) => [p, r.p[i]] as [string, number]).filter((z) => z[1]).sort((a, b) => b[1] - a[1]);
  const tb = sum(B.filter((b) => !b.s), NT);
  const ins = D.nama.filter((z) => z.u === u);
  return (
    <>
      <Kepala judul={"Rincian unit " + u} sub="Akun Persona menurut bagian dan platform, tanda risiko, dan kemajuan penutupan." />
      <div className="f">
        <PilihNavigasi label="Pilih unit" nilai={`/persona/unit/${u}`} opsi={q.map((z) => ({ nilai: `/persona/unit/${z.u}`, label: z.u }))} />
      </div>
      <div className="g">
        <Kpi judul="Akun Persona" nilai={nf(n)} sub={pc(n, NN) + " dari seluruh klaster"} kelas="nf" />
        <Kpi judul="Akun Official" nilai={A.filter((a) => a.u === u).length} sub={<Link href={`/official?u=${u}`}>Lihat daftarnya</Link>} kelas="of" />
        <Kpi judul="Bagian tercatat" nilai={B.filter((b) => b.s).length} sub={tb ? `${nf(tb)} akun tanpa bagian` : "Semua akun punya bagian"} />
        <Kpi judul="Ditutup" nilai={nf(t.n)} sub={`dari ${nf(n)} akun`} />
        <Kartu c="c6" judul="Akun per platform" catatan="Jumlah akun yang tercatat.">{ps.map(([p, v]) => <Batang key={p} l={p} v={v} mx={ps[0][1]} kelas="n" />)}</Kartu>
        <Kartu c="c6" judul="Tanda risiko" catatan="Satu akun bisa punya lebih dari satu tanda.">
          {KR.map(([k, l]) => <Batang key={k} l={l} v={r[k] as number} mx={n} kelas="n" tip={`${l}: ${nf(r[k] as number)} dari ${nf(n)} akun`} />)}
        </Kartu>
        <Kartu judul="Bagian dan platform" catatan={tb === n ? "Unit ini belum mencatat bagian untuk akunnya. Minta unit melengkapinya saat klarifikasi." : "Jumlah akun di tiap bagian."}>
          <PetaPanas kepala={[...P, "Total"]} baris={B.map((b) => [nm(b), [...b.p, NT(b)]])} warnaVar="--o" />
        </Kartu>
        <Kartu judul="Penertiban">
          <dl>
            <dt>Status</dt><dd><PilTertib st={t.st} /></dd>
            <dt>Ditutup</dt><dd>{nf(t.n)} dari {nf(n)} akun ({pc(t.n, n)})</dd>
            <dt>Memakai nama instansi</dt><dd>{ins.length ? <Link href="/persona/instansi">{sum(ins, (z) => z.n)} akun perlu diakui atau ditutup</Link> : "Tidak ada yang terdata"}</dd>
            <dt>Catatan</dt><dd>{t.c || "Belum ada"}</dd>
          </dl>
        </Kartu>
      </div>
    </>
  );
}
