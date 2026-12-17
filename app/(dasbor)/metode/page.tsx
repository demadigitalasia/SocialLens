import { Fragment } from "react";
import { Kartu, Status } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { jam, nf } from "@/lib/format";

export const metadata = { title: "Data dan metode | SocialLens" };
const STATUS_ARTI = ["Posting terakhir 30 hari atau kurang", "Posting terakhir 31 sampai 90 hari", "Posting terakhir lebih dari 90 hari", "Belum pernah posting", "Dikunci, tidak ditemukan, tidak terbaca, atau belum diperiksa"];

export default async function Metode() {
  const { D, A, PS } = await ambilData();
  return (
    <>
      <Kepala judul="Data dan metode" sub="Asal data dan cara menghitungnya." />
      <div className="g">
        <Kartu judul="Sumber">
          <dl>
            <dt>Daftar akun</dt><dd>Google Sheets, diambil {jam(D.sheets)}, ditambah {A.filter((r) => r.luar).length} akun Official hasil pencarian.</dd>
            <dt>Daftar akun Persona</dt><dd>Google Sheets, diambil {jam(D.sheets)}; {nf(PS.length)} baris, termasuk email dan PIC. Halaman ini internal dan tidak boleh dibagikan.</dd>
            <dt>Data publik</dt><dd>Diperiksa 16 Desember 2026. {A.filter((r) => !r.cek).length} akun belum diperiksa.</dd>
            <dt>Label klaster</dt><dd>Ditentukan dari nama akun, email, dan hasil pencarian, belum dicocokkan dengan daftar resmi.</dd>
          </dl>
        </Kartu>
        <Kartu judul="Status akun Official">
          <dl>{STATUS_ARTI.map((x, i) => <Fragment key={i}><dt><Status st={i} /></dt><dd>{x}</dd></Fragment>)}</dl>
        </Kartu>
        <Kartu judul="Batasan">
          <ol>
            <li><b>Akun kecil balai</b>{A.filter((r) => r.balai).length} akun Instagram balai BPSDM dihitung terpisah pada angka keaktifan, karena jumlahnya banyak dan pengikutnya sedikit.</li>
            <li><b>Interaksi</b>Rata-rata suka dan komentar per posting dari sampel terbaru. Cara menghitungnya berbeda tiap platform, jadi bandingkan hanya di platform yang sama.</li>
            <li><b>Akun Persona</b>Klaster ini berisi semua akun di luar Official, termasuk yang belum diklarifikasi unit, jadi belum tentu semuanya persona. Daftar per akun ada di menu List akun Persona, termasuk email dan PIC dari Google Sheets. Kinerja per akun (pengikut dan interaksi) baru tersedia untuk Instagram.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
