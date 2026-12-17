import { desc, ne } from "drizzle-orm";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { aiAktif, bacaPengaturan } from "@/lib/ai/pengaturan";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { sinkron } from "@/lib/db/skema";
import { sumberAktif } from "@/lib/sinkron/jalankan";
import { emailAkunLayanan } from "@/lib/sinkron/sumber";
import { FormSumber, PanelRefresh } from "./panel";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "Refresh data | SocialLens" };
const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default async function Sinkron() {
  const u = await wajibPeran("admin", "editor");
  const db = await ambilDb();
  const sumber = await sumberAktif(db);
  const riwayat = await db.select().from(sinkron).where(ne(sinkron.status, "impor-awal")).orderBy(desc(sinkron.id)).limit(20);
  const email = emailAkunLayanan();
  const ai = aiAktif(await bacaPengaturan(db));
  return (
    <>
      <Kepala judul="Refresh data" sub="Cocokkan daftar akun dengan Google Sheets. Metrik, klasifikasi, dan keputusan tidak tersentuh." />
      <div className="g">
        <Kartu judul="Perubahan di Google Sheets" catatan="Tidak ada yang berubah sebelum Admin klik Terapkan.">
          {sumber ? <PanelRefresh admin={u.peran === "admin"} ai={ai} /> : <Kosong judul="Belum ada sumber" kecil>Admin perlu menyimpan tautan Google Sheets dulu.</Kosong>}
        </Kartu>
        {u.peran === "admin" ? (
          <Kartu judul="Sumber data">
            {email ? (
              <p>Bagikan spreadsheet sebagai <b>Pembaca</b> ke <code>{email}</code>.</p>
            ) : (
              <p className="mg">Akun layanan Google belum diisi, jadi spreadsheet harus terbuka untuk siapa saja yang punya tautan. Spreadsheet ini memuat email dan PIC; sebaiknya isi <code>GOOGLE_SERVICE_ACCOUNT_JSON</code> di server.</p>
            )}
            <FormSumber tautan={sumber?.tautan ?? ""} jadwal={sumber?.jadwal ?? "mati"} />
          </Kartu>
        ) : null}
        <Kartu judul="Refresh terakhir">
          {riwayat.length ? (
            <div className="sc">
              <table>
                <thead><tr><th>Waktu</th><th>Pengguna</th><th>Hasil</th><th className="nu">Baru</th><th className="nu">Berubah</th><th className="nu">Hilang</th></tr></thead>
                <tbody>
                  {riwayat.map((r) => (
                    <tr key={r.id}><td className="nu">{waktu.format(r.waktu)}</td><td>{r.pengguna}</td><td>{r.status}</td><td className="nu">{r.baru}</td><td className="nu">{r.berubah}</td><td className="nu">{r.hilang}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mk">Belum pernah refresh.</p>
          )}
        </Kartu>
      </div>
    </>
  );
}
