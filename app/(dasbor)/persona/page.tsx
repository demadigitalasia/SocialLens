import { Batang, Kartu, Kpi, PetaPanas } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import Link from "next/link";
import { ambilData } from "@/lib/data";
import { nf, pc, sum } from "@/lib/format";

export const metadata = { title: "Ringkasan akun Persona | SocialLens" };

export default async function RingkasanPersona() {
  const { D, A, U, P, NT, NN, tutup } = await ambilData();
  const t: [string, number][] = P.map((p, i) => [p, sum(D.non, (r) => r.p[i])]);
  const q = [...D.non].filter(NT).sort((a, b) => NT(b) - NT(a));
  const t3 = q.slice(0, 3);
  const tp = [...t].sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Kepala judul="Ringkasan akun Persona" sub={<>Sebaran akun per unit dan platform. Data ditampilkan sebagai kelompok; <Link href="/persona/daftar">buka daftar per akun</Link>.</>} />
      <div className="g">
        <Kpi judul="Akun Persona" nilai={nf(NN)} sub={pc(NN, NN + A.length) + " dari semua akun"} kelas="nf" />
        <Kpi judul="Unit" nilai={q.length} sub={`dari ${U.length} unit`} />
        <Kpi judul="Tiga unit terbesar" nilai={pc(sum(t3, NT), NN)} sub={t3.map((r) => r.u).join(", ")} />
        <Kpi judul="Ditutup" nilai={nf(tutup)} sub={`dari ${nf(NN)} akun`} />
        <Kartu c="c6" judul="Akun per unit" catatan="Klik unit untuk membuka rinciannya.">
          {q.map((r) => <Batang key={r.u} l={r.u} v={NT(r)} mx={NT(q[0])} kelas="n" href={`/persona/unit/${r.u}`} />)}
        </Kartu>
        <Kartu c="c6" judul="Akun per platform" catatan="Jumlah akun yang tercatat.">
          {tp.map(([p, n]) => <Batang key={p} l={p} v={n} mx={tp[0][1]} kelas="n" />)}
        </Kartu>
        <Kartu judul="Unit dan platform" catatan="Jumlah sekitar 100 di satu kotak mengisyaratkan adanya jatah akun. Tanyakan dasar pembuatannya ke unit.">
          <PetaPanas kepala={P} baris={q.map((r) => [r.u, r.p])} warnaVar="--o" />
        </Kartu>
      </div>
    </>
  );
}
