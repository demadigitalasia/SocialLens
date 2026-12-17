import { desc } from "drizzle-orm";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { impor } from "@/lib/db/skema";
import { KOLOM } from "@/lib/impor/akun-csv";
import { KOLOM_METRIK } from "@/lib/impor/metrik-csv";
import { pratinjau, pratinjauMetrik, terapkan, terapkanImporMetrik } from "./aksi";
import { FormImpor } from "./form-impor";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "Impor CSV | SocialLens" };
const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default async function Impor() {
  await wajibPeran("admin", "editor");
  const riwayat = await (await ambilDb()).select().from(impor).orderBy(desc(impor.id)).limit(20);
  return (
    <>
      <Kepala judul="Impor CSV" sub="Masukkan atau perbarui banyak akun dan metrik sekaligus. Akun dicocokkan lewat unit, platform, dan nama akun." />
      <div className="g">
        <Kartu judul="Langkah" catatan={<a href="/admin/impor/templat" download>Unduh templat CSV</a>}>
          <ol>
            <li>Unduh templat, isi, lalu <b>hapus baris contohnya</b>. Maksimal 5 MB dan 5.000 baris.</li>
            <li>Pilih berkas dan klik Periksa. Tidak ada yang berubah sebelum Anda klik Terapkan.</li>
            <li>Periksa baris baru, berubah, dan ditolak. Terapkan memasukkan semuanya dalam satu transaksi.</li>
          </ol>
          <p className="mk">Kolom: {KOLOM.join(", ")}. Klaster diisi official atau persona; Perlu Konfirmasi diisi Ya atau Tidak.</p>
          <FormImpor pratinjau={pratinjau} terapkan={terapkan} label="Berkas CSV akun" />
        </Kartu>
        <Kartu judul="Impor metrik" catatan={<a href="/admin/impor/templat-metrik" download>Unduh templat metrik</a>}>
          <p>Untuk akun yang sudah terdaftar. Satu baris per akun per tanggal cek; tanggal yang sudah ada diperbarui.</p>
          <p className="mk">Kolom: {KOLOM_METRIK.join(", ")}. Tanggal ditulis tahun-bulan-hari. Kondisi dikosongkan bila akun terbaca.</p>
          <FormImpor pratinjau={pratinjauMetrik} terapkan={terapkanImporMetrik} label="Berkas CSV metrik" />
        </Kartu>
        <Kartu judul="Impor terakhir">
          {riwayat.length ? (
            <div className="sc">
              <table>
                <thead><tr><th>Waktu</th><th>Pengguna</th><th>Berkas</th><th className="nu">Baris</th><th>Hasil</th></tr></thead>
                <tbody>
                  {riwayat.map((r) => (
                    <tr key={r.id}><td className="nu">{waktu.format(r.waktu)}</td><td>{r.pengguna}</td><td>{r.berkas}</td><td className="nu">{r.jumlahBaris}</td><td>{r.hasil}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Kosong judul="Belum ada impor" kecil>Riwayat muncul setelah berkas pertama diterapkan.</Kosong>
          )}
        </Kartu>
      </div>
    </>
  );
}
