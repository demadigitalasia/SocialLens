import { Kartu, Kpi, PetaPanas } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { nf, sum } from "@/lib/format";

export const metadata = { title: "Analisis risiko Persona | SocialLens" };
const K: ["dom" | "sama" | "dua" | "kosong", string, string][] = [
  ["dom", "Email domain tidak umum", "Sebagian adalah layanan email sementara"],
  ["sama", "Email dipakai bersama", "Satu email untuk beberapa akun di platform yang sama"],
  ["dua", "Tercatat di dua unit", "Setiap akun dihitung dua kali, sekali di tiap unit"],
  ["kosong", "Tanpa nama akun", "Hanya email yang tercatat"],
];

export default async function Risiko() {
  const { D, NT } = await ambilData();
  const q = D.non.filter(NT);
  return (
    <>
      <Kepala judul="Analisis risiko Persona" sub="Tanda yang perlu ditinjau, dihitung per unit. Satu akun bisa punya lebih dari satu tanda." />
      <div className="g">
        {K.map(([k, t, s]) => <Kpi key={k} judul={t} nilai={nf(sum(q, (r) => r[k]))} sub={s} />)}
        <Kartu judul="Tanda risiko per unit" catatan="Jumlah akun.">
          <PetaPanas kepala={K.map((k) => k[1])} baris={q.map((r) => [r.u, K.map((k) => r[k[0]])])} warnaVar="--o" />
        </Kartu>
        <Kartu c="c6" judul="Mengapa ini berisiko">
          <ol>
            <li><b>Kepercayaan publik</b>Akun yang tampak seperti warga biasa, tetapi dikelola instansi, dapat menyesatkan pembaca.</li>
            <li><b>Aturan platform</b>Jaringan akun yang menyamarkan pengelolanya dapat dihapus, dan akun resmi bisa ikut terdampak.</li>
            <li><b>Data pribadi</b>Sebagian akun mungkin milik pribadi pegawai dan tidak semestinya didata kantor.</li>
          </ol>
        </Kartu>
        <Kartu c="c6" judul="Catatan di Google Sheets" catatan="Belum membuktikan tujuan akun, tetapi perlu dijelaskan unitnya.">
          <ol>
            <li><b>IPDN</b>Judul bagian “INSTAGRAM (100 AKUN)” dan keterangan “100 % anonim”.</li>
            <li><b>BANGDA</b>Keterangan “150 steril”.</li>
            <li><b>KEUDA</b>120 akun, tepat 20 untuk tiap direktorat dan sekretariat.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
