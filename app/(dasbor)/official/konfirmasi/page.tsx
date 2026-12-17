import Link from "next/link";
import { Kartu, Kpi, Plat, Status, Tabel } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { nf, pc, v0 } from "@/lib/format";
import { pengikut } from "@/lib/hitung/akun";

export const metadata = { title: "Konfirmasi akun Official | SocialLens" };

export default async function Konfirmasi() {
  const { A, P, kf } = await ambilData();
  const a = [...kf].sort((x, y) => (y.fol || 0) - (x.fol || 0));
  return (
    <>
      <Kepala judul="Konfirmasi akun Official" sub="Akun yang dilabeli Official dari nama atau hasil pencarian, tetapi belum dipastikan ke unitnya." ekspor="/api/ekspor/konfirmasi" />
      <div className="g">
        <Kpi judul="Perlu konfirmasi" nilai={a.length} sub={`dari ${A.length} akun Official`} />
        <Kpi judul="Pengikut yang dipegang" nilai={pc(pengikut(a), pengikut(A))} sub={nf(pengikut(a)) + " pengikut"} />
        <Kpi judul="Di luar Google Sheets" nilai={a.filter((r) => r.luar).length} sub="ditemukan lewat pencarian" />
        <Kpi judul="Unit terkait" nilai={new Set(a.map((r) => r.u)).size} sub="perlu memberi jawaban" />
        <Kartu judul="Daftar konfirmasi" catatan="Urut dari pengikut terbanyak.">
          <Tabel kepala={["Nama akun", "Platform", "Unit", { nu: "Pengikut" }, "Status", "Dasar label"]}>
            {a.map((r) => (
              <tr key={r.id}>
                <th><Link href={`/official/profil/${r.id}`}>{r.h}</Link></th>
                <td><Plat p={r.p} P={P} /></td><td>{r.u}</td><td className="nu">{v0(r.fol)}</td><td><Status st={r.st} /></td><td>{r.w.split(";")[0]}</td>
              </tr>
            ))}
          </Tabel>
        </Kartu>
      </div>
    </>
  );
}
