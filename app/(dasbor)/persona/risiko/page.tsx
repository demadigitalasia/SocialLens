import Link from "next/link";
import { Copy, Landmark, LockKeyhole, MailWarning, Scale, Users, UserX } from "lucide-react";
import { Batang, Kartu, PetaPanas } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { ambilData } from "@/lib/data";
import { nf, pc, sum } from "@/lib/format";

export const metadata = { title: "Analisis risiko Persona | SocialLens" };
type Kunci = "dom" | "sama" | "dua" | "kosong";
const K: [Kunci, string, string, typeof Copy][] = [
  ["dom", "Email domain tidak umum", "Sebagian adalah layanan email sementara.", MailWarning],
  ["sama", "Email dipakai bersama", "Satu email untuk beberapa akun di platform yang sama.", Users],
  ["dua", "Tercatat di dua unit", "Setiap akun dihitung dua kali, sekali di tiap unit.", Copy],
  ["kosong", "Tanpa nama akun", "Hanya email yang tercatat.", UserX],
];
const ALASAN: [typeof Copy, string, string][] = [
  [Landmark, "Kepercayaan publik", "Akun yang tampak seperti warga biasa, tetapi dikelola instansi, dapat menyesatkan pembaca."],
  [Scale, "Aturan platform", "Jaringan akun yang menyamarkan pengelolanya dapat dihapus, dan akun resmi bisa ikut terdampak."],
  [LockKeyhole, "Data pribadi", "Sebagian akun mungkin milik pribadi pegawai dan tidak semestinya didata kantor."],
];
const CATATAN: [string, string][] = [
  ["IPDN", "Judul bagian “INSTAGRAM (100 AKUN)” dan keterangan “100 % anonim”."],
  ["BANGDA", "Keterangan “150 steril”."],
  ["KEUDA", "120 akun, tepat 20 untuk tiap direktorat dan sekretariat."],
];

export default async function Risiko() {
  const { D, PS, NT, NN } = await ambilData();
  const q = D.non.filter(NT);
  const tanda = (r: (typeof q)[number]) => sum(K, ([k]) => r[k]);
  const ada = q.filter(tanda).sort((a, b) => tanda(b) - tanda(a));
  const bersih = q.filter((r) => !tanda(r)).map((r) => r.u);
  const kena = PS.filter((r) => r.q.some((k) => K.some(([x]) => x === k))).length;
  const unitDi = (k: Kunci) => q.filter((r) => r[k]).length;

  return (
    <>
      <Kepala judul="Analisis risiko Persona" sub="Tanda yang perlu ditinjau, dihitung per unit. Satu akun bisa punya lebih dari satu tanda." />
      <div className="g">
        <section className="c c6 hero rk-hero">
          <div><p>Baris akun Persona dengan minimal satu tanda</p><b>{nf(kena)}</b></div>
          <div className="hp" role="img" aria-label={`${pc(kena, NN)} punya tanda, ${pc(NN - kena, NN)} tanpa tanda`}>
            <div>
              <i style={{ flex: `${kena} 1 0`, background: "var(--b)" }} data-tip={`Punya tanda: ${nf(kena)} baris (${pc(kena, NN)})`} />
              <i style={{ flex: `${NN - kena} 1 0`, background: "var(--z2)" }} data-tip={`Tanpa tanda: ${nf(NN - kena)} baris (${pc(NN - kena, NN)})`} />
            </div>
            <p>
              <span><i style={{ background: "var(--b)" }} />Punya tanda {pc(kena, NN)}</span>
              <span><i style={{ background: "var(--z2)" }} />Tanpa tanda {pc(NN - kena, NN)}</span>
            </p>
          </div>
          <div className="hs">
            <Link href="/persona/daftar"><strong>{nf(NN)}</strong>baris Persona</Link>
            <Link href="/persona/unit"><strong>{ada.length}</strong>dari {q.length} unit punya tanda</Link>
            {ada[0] ? <Link href={`/persona/unit/${encodeURIComponent(ada[0].u)}`}><strong>{ada[0].u}</strong>tanda terbanyak</Link> : null}
          </div>
        </section>

        <Kartu c="c6" judul="Unit dengan tanda terbanyak" catatan="Jumlah tanda di tiap unit. Klik untuk membuka rincian unit.">
          <div className="rk-un">
            {ada.map((r, i) => (
              <Batang key={r.u} l={`${i + 1}. ${r.u}`} v={tanda(r)} mx={tanda(ada[0])} href={`/persona/unit/${encodeURIComponent(r.u)}`}
                tip={K.filter(([k]) => r[k]).map(([k, l]) => `${l} ${nf(r[k])}`).join(" · ")} />
            ))}
          </div>
        </Kartu>

        {K.map(([k, t, s, Ikon]) => {
          const v = sum(q, (r) => r[k]);
          return (
            <Link key={k} href={`/persona/daftar?c=${k}`} className="c c3 k rk-k" data-nol={v ? undefined : ""}>
              <span><Ikon aria-hidden="true" />{t}</span>
              <b>{nf(v)}</b>
              <small>{s}</small>
              <em>{unitDi(k) ? `di ${unitDi(k)} unit` : "Tidak ada"}<i aria-hidden="true">Lihat akun →</i></em>
            </Link>
          );
        })}

        <Kartu judul="Tanda risiko per unit" catatan={`Jumlah akun, diurutkan dari unit dengan tanda terbanyak.${bersih.length ? ` Tanpa tanda: ${bersih.join(", ")}.` : ""}`}>
          <PetaPanas kepala={[...K.map((k) => k[1]), "Total"]} baris={ada.map((r) => [r.u, [...K.map(([k]) => r[k]), tanda(r)]])} warnaVar="--o" />
        </Kartu>

        <Kartu c="c6" judul="Mengapa ini berisiko">
          <ul className="rk-al">
            {ALASAN.map(([Ikon, j, t]) => <li key={j}><span><Ikon aria-hidden="true" /></span><div><b>{j}</b>{t}</div></li>)}
          </ul>
        </Kartu>
        <Kartu c="c6" judul="Catatan di Google Sheets" catatan="Belum membuktikan tujuan akun, tetapi perlu dijelaskan unitnya.">
          <ul className="rk-cs">
            {CATATAN.map(([u, t]) => (
              <li key={u}><Link href={`/persona/unit/${u}`}>{u}</Link><p>{t}</p></li>
            ))}
          </ul>
        </Kartu>
      </div>
    </>
  );
}
