import { Kartu, Tabel } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { sum } from "@/lib/format";

export const metadata = { title: "Akun bernama instansi | SocialLens" };

export default async function Instansi() {
  const { D } = await ambilData();
  const n = sum(D.nama, (r) => r.n);
  return (
    <>
      <Kepala judul="Akun bernama instansi" sub="Akun di klaster Persona yang terbuka memakai nama instansi. Unit perlu memilih: mengakuinya sebagai akun resmi atau menutupnya." />
      <div className="g">
        <Kartu judul={`${n} akun perlu keputusan`} catatan="Nama yang memuat nama orang ditulis sebagai pola, karena bisa jadi milik pegawai.">
          <Tabel kepala={["Akun", "Unit", "Platform", { nu: "Jumlah" }, "Alasan masuk daftar"]}>
            {D.nama.map((r, i) => (
              <tr key={i}>
                <th>{r.h}</th>
                <td>{r.u}{r.s ? <><br /><small className="mu">{r.s}</small></> : null}</td>
                <td>{r.p}</td><td className="nu">{r.n}</td><td>{r.w}</td>
              </tr>
            ))}
          </Tabel>
        </Kartu>
        <Kartu judul="Syarat menjadi akun Official">
          <ol>
            <li><b>Identitas terbuka</b>Nama unit dan tautan situs resmi tercantum di profil.</li>
            <li><b>Ada penanggung jawab</b>PIC dan email dinas tercatat.</li>
            <li><b>Dikonfirmasi unit</b>Pimpinan unit menyatakan akun itu miliknya.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
