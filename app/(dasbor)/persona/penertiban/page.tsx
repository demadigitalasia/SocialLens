import Link from "next/link";
import { Kartu, Kpi, PilTertib, Tabel } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { ambilData } from "@/lib/data";
import { nf } from "@/lib/format";
import { FormPenertiban } from "./form-penertiban";

export const metadata = { title: "Penertiban Persona | SocialLens" };

export default async function Penertiban() {
  const { D, NT, NN, tutup, tertib } = await ambilData();
  const q = D.non.filter(NT);
  const bolehUbah = (await penggunaSaatIni())?.peran !== "pembaca";
  return (
    <>
      <Kepala judul="Penertiban Persona" sub="Kemajuan peninjauan dan penutupan akun di tiap unit." />
      <div className="g">
        <Kpi judul="Akun ditutup" nilai={nf(tutup)} sub={`dari ${nf(NN)} akun`} />
        <Kpi judul="Unit belum ditinjau" nilai={D.tertib.filter((r) => r.st === "Belum ditinjau").length} sub={`dari ${q.length} unit yang punya akun`} />
        <Kartu judul="Status tiap unit">
          <Tabel kepala={["Unit", "Status", { nu: "Akun" }, { nu: "Ditutup" }, "Kemajuan", "Catatan"]}>
            {q.map((r) => {
              const t = tertib[r.u], n = NT(r);
              return (
                <tr key={r.u}>
                  <th><Link href={`/persona/unit/${r.u}`}>{r.u}</Link></th>
                  <td><PilTertib st={t.st} /></td><td className="nu">{nf(n)}</td><td className="nu">{nf(t.n)}</td>
                  <td style={{ width: "26%" }}>
                    <div className="r" style={{ display: "block", padding: "4px 0" }} data-tip={`${r.u}: ${t.n} dari ${n} ditutup`}>
                      <i>{t.n ? <u style={{ width: `${Math.min(100, (t.n / n) * 100)}%` }} /> : null}</i>
                    </div>
                  </td>
                  <td>{t.c || ""}</td>
                </tr>
              );
            })}
          </Tabel>
        </Kartu>
        {bolehUbah ? (
          <Kartu judul="Ubah keputusan unit">
            <FormPenertiban baris={q.map((r) => tertib[r.u])} />
          </Kartu>
        ) : null}
        <Kartu judul="Langkah penertiban">
          <ol>
            <li><b>Bekukan aktivitas</b>Hentikan posting, suka, dan komentar dari semua akun anonim.</li>
            <li><b>Hapus jatah jumlah akun</b>Cabut target akun per unit atau direktorat.</li>
            <li><b>Simpan catatan</b>Jangan menghapus data sebelum Inspektorat dan bagian hukum selesai meninjau.</li>
            <li><b>Pisahkan akun pribadi pegawai</b>Keluarkan dari daftar, termasuk email dan namanya.</li>
            <li><b>Akui atau tutup</b>Akun yang dipertahankan harus mencantumkan unitnya secara terbuka.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
