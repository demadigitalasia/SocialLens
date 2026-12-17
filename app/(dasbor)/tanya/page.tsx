import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { Percakapan } from "@/components/robot/percakapan";
import { aiAktif, bacaPengaturan } from "@/lib/ai/pengaturan";
import { wajibMasuk } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";

export const metadata = { title: "Tanya data | SocialLens" };

export default async function Tanya() {
  const u = await wajibMasuk();
  const aktif = aiAktif(await bacaPengaturan(await ambilDb()));
  return (
    <>
      <Kepala judul="Tanya data" sub="Tanyakan apa saja tentang data di dashboard ini. Angka dihitung sistem; AI merangkai jawabannya." />
      <div className="g">
        <Kartu c="c8 tny" judul="Percakapan">
          <Percakapan siapa={u.email} aktif={aktif} contoh={["Ringkas kondisi akun Official", "Unit mana yang paling banyak akun Official berhenti?", "Akun Official mana dengan pengikut terbanyak?", "Berapa akun Persona yang perlu dikonfirmasi per unit?"]} />
        </Kartu>
        <Kartu c="c4" judul="Cara kerjanya">
          <p className="ai-st" data-aktif={aktif || undefined}><i aria-hidden="true" />{aktif ? "AI aktif" : "AI belum aktif"}</p>
          <ol>
            <li><b>AI memilih perhitungan</b>Pertanyaan Anda diterjemahkan menjadi perhitungan yang sudah disiapkan.</li>
            <li><b>Sistem menghitung angkanya</b>Angka diambil dari database dasbor ini, bukan dikarang AI.</li>
            <li><b>Data pribadi tidak dikirim</b>Email, PIC, dan nama akun Persona tidak pernah dikirim ke DeepSeek.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
