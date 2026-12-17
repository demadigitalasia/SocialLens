import { Kepala } from "@/components/kepala";

export const metadata = { title: "Tanya data | SocialLens" };

export default function Tanya() {
  return (
    <>
      <Kepala judul="Tanya data" sub="Tanyakan apa saja tentang data di dashboard ini. Angka dihitung sistem; AI merangkai jawabannya." />
      <section className="c"><p>Fitur ini dibuat di tahap 5, setelah login dan pengaturan kunci AI di menu Admin tersedia.</p></section>
    </>
  );
}
