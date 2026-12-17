import Image from "next/image";
import { redirect } from "next/navigation";
import { BarChart3, MessageSquareText, RefreshCw, ShieldCheck } from "lucide-react";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { FormulirMasuk } from "./formulir";
import "./masuk.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk · SocialLens" };

const FITUR = [
  { Ikon: BarChart3, j: "Official dan Persona", t: "Status, pengikut, dan aktivitas akun per unit kerja." },
  { Ikon: RefreshCw, j: "Refresh dari spreadsheet", t: "Data diperbarui dari Google Sheets tanpa salin manual." },
  { Ikon: MessageSquareText, j: "Tanya data", t: "Ajukan pertanyaan dengan bahasa sehari-hari." },
];

export default async function Masuk({ searchParams }: { searchParams: Promise<{ ke?: string }> }) {
  if (await penggunaSaatIni()) redirect("/");
  const { ke } = await searchParams;
  return (
    <main className="ms">
      <aside className="ms-mrk" aria-label="Tentang SocialLens">
        <p className="ms-ey"><i aria-hidden="true" />SocialLens</p>
        <h2>Pantau media sosial unit kerja dalam satu dasbor.</h2>
        <ul className="ms-ft">
          {FITUR.map(({ Ikon, j, t }) => (
            <li key={j}><span><Ikon aria-hidden="true" /></span><div><b>{j}</b>{t}</div></li>
          ))}
        </ul>
        <Image className="ms-il" src="/gambar/masuk/ilustrasi-masuk.png" alt="" width={1600} height={1200} sizes="(max-width: 900px) 0px, 40vw" priority />
      </aside>

      <section className="ms-fm">
        <div className="ms-kt">
          <Image src="/logo-sociallens.png" alt="SocialLens" width={152} height={51} priority />
          <h1>Masuk</h1>
          <p className="ms-sb">Gunakan email dan kata sandi yang diberikan admin.</p>
          <FormulirMasuk ke={ke} />
          <p className="ms-ct"><ShieldCheck aria-hidden="true" />Khusus pengguna internal. Lupa kata sandi? Hubungi admin dasbor.</p>
        </div>
      </section>
    </main>
  );
}
