import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Batang, Donat, Kartu, Kpi, PetaPanas, PilTertib, Ukur, warna } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { PilihNavigasi } from "@/components/pilih-navigasi";
import { ambilData } from "@/lib/data";
import { nf, pc, sum } from "@/lib/format";

const KR: [keyof import("@/lib/hitung/tipe").RekapUnit, string][] = [["dom", "Email domain tidak umum"], ["sama", "Email dipakai bersama"], ["dua", "Tercatat di dua unit"], ["kosong", "Tanpa nama akun"]];
const BANDING = 8;
const lebar = (a: number, b: number) => `${b ? Math.min(100, (a / b) * 100) : 0}%`;

export async function RincianUnit({ unit }: { unit?: string }) {
  const { D, A, P, NT, NN, tertib } = await ambilData();
  const q = D.non.filter(NT);
  const urut = [...q].sort((a, b) => NT(b) - NT(a));
  const u = unit && q.some((r) => r.u === unit) ? unit : urut[0].u;
  const r = q.find((z) => z.u === u)!;
  const n = NT(r);
  const t = tertib[u];
  const B = D.bagian.filter((b) => b.u === u);
  const nm = (b: { s: string }) => b.s || "Bagian tidak tercatat";
  const ps = P.map((p, i) => [p, r.p[i], warna(P, p)] as [string, number, string]).filter((z) => z[1]).sort((a, b) => b[1] - a[1]);
  const tb = sum(B.filter((b) => !b.s), NT);
  const ins = D.nama.filter((z) => z.u === u);
  const daftar = `/persona/daftar?u=${encodeURIComponent(u)}`;

  const posisi = urut.findIndex((z) => z.u === u);
  const i = q.findIndex((z) => z.u === u);
  const [seb, ber] = [q[(i - 1 + q.length) % q.length].u, q[(i + 1) % q.length].u];
  const banding = posisi < BANDING ? urut.slice(0, BANDING) : [...urut.slice(0, BANDING - 1), r];
  const risiko = KR.map(([k, l]) => [k, l, r[k] as number] as const);
  const adaRisiko = risiko.filter((x) => x[2]).length;

  return (
    <>
      <Kepala judul={"Rincian unit " + u} sub="Akun Persona menurut bagian dan platform, tanda risiko, dan kemajuan penutupan." />
      <div className="f ru-nav">
        <Link href={`/persona/unit/${encodeURIComponent(seb)}`} className="ru-pn" aria-label={`Unit sebelumnya: ${seb}`} data-tip={seb}><ChevronLeft aria-hidden="true" /></Link>
        <PilihNavigasi label="Pilih unit" nilai={`/persona/unit/${u}`} opsi={q.map((z) => ({ nilai: `/persona/unit/${z.u}`, label: z.u }))} />
        <Link href={`/persona/unit/${encodeURIComponent(ber)}`} className="ru-pn" aria-label={`Unit berikutnya: ${ber}`} data-tip={ber}><ChevronRight aria-hidden="true" /></Link>
        <p className="ru-ps">
          <span><b>#{posisi + 1}</b> dari {q.length} unit menurut jumlah akun Persona</span>
          <PilTertib st={t.st} />
        </p>
      </div>
      <div className="g">
        <Kpi judul="Akun Persona" nilai={nf(n)} sub={pc(n, NN) + " dari seluruh klaster"} kelas="nf"
          tambahan={<i className="ru-bg" aria-hidden="true"><u style={{ width: lebar(n, NN) }} /></i>} />
        <Kpi judul="Akun Official" nilai={A.filter((a) => a.u === u).length} sub={<Link href={`/official?u=${u}`}>Lihat daftarnya</Link>} kelas="of" />
        <Kpi judul="Bagian tercatat" nilai={B.filter((b) => b.s).length} sub={tb ? `${nf(tb)} akun tanpa bagian` : "Semua akun punya bagian"} />
        <Kpi judul="Ditutup" nilai={nf(t.n)} sub={`${pc(t.n, n)} dari ${nf(n)} akun`}
          tambahan={<i className="ru-bg ru-hj" aria-hidden="true"><u style={{ width: lebar(t.n, n) }} /></i>} />

        <Kartu c="c4" judul="Akun per platform" catatan="Klik platform untuk melihat akunnya." aksi={["List akun", daftar]}>
          <div className="dw ru-dw">
            <Donat a={ps} total={n} tengah={<><b>{nf(n)}</b><small>akun</small></>} />
            <div className="dl">
              {ps.map(([p, v, x]) => (
                <Link key={p} href={`${daftar}&p=${encodeURIComponent(p)}`}><i style={{ ["--x" as string]: x }} /><span>{p}</span><em>{nf(v)}</em><small>{pc(v, n)}</small></Link>
              ))}
            </div>
          </div>
        </Kartu>

        <Kartu c="c4" judul="Tanda risiko" catatan={adaRisiko ? "Satu akun bisa punya lebih dari satu tanda. Klik untuk melihat akunnya." : "Tidak ada tanda risiko di unit ini."}>
          <div className="ru-rs">
            {risiko.map(([k, l, v]) => (
              <Batang key={k} l={l} v={v} mx={n} kelas={v ? "" : "ru-nol"} href={v ? `${daftar}&c=${k}` : undefined} tip={`${l}: ${nf(v)} dari ${nf(n)} akun (${pc(v, n)})`} />
            ))}
          </div>
        </Kartu>

        <Kartu c="c4" judul="Dibanding unit lain" catatan="Unit dengan akun Persona terbanyak. Klik untuk berpindah unit.">
          <div className="ru-bd">
            {banding.map((z) => (
              <Batang key={z.u} l={`${urut.indexOf(z) + 1}. ${z.u}`} v={NT(z)} mx={NT(urut[0])} kelas={z.u === u ? "ru-ini" : "n"} href={z.u === u ? undefined : `/persona/unit/${encodeURIComponent(z.u)}`} />
            ))}
          </div>
        </Kartu>

        <Kartu c="c7" judul="Bagian dan platform" catatan={tb === n ? "Unit ini belum mencatat bagian untuk akunnya. Minta unit melengkapinya saat klarifikasi." : "Jumlah akun di tiap bagian."}>
          <PetaPanas kepala={[...P, "Total"]} baris={B.map((b) => [nm(b), [...b.p, NT(b)]])} warnaVar="--o" />
        </Kartu>

        <Kartu c="c5" judul="Penertiban" aksi={["Halaman penertiban", "/persona/penertiban"]}>
          <div className="ru-tt">
            <Ukur n={t.n} t={n || 1} sub={`${nf(t.n)} dari ${nf(n)} akun ditutup`} />
            <dl>
              <dt>Status</dt><dd><PilTertib st={t.st} /></dd>
              <dt>Nama instansi</dt><dd>{ins.length ? <Link href="/persona/instansi">{sum(ins, (z) => z.n)} akun perlu diakui atau ditutup</Link> : "Tidak ada yang terdata"}</dd>
              <dt>Catatan</dt><dd>{t.c || <span className="ru-kos">Belum ada catatan</span>}</dd>
            </dl>
          </div>
        </Kartu>
      </div>
    </>
  );
}
