import { desc } from "drizzle-orm";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { audit } from "@/lib/db/skema";

export const metadata = { title: "Riwayat | SocialLens" };

const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default async function Riwayat() {
  await wajibPeran("admin");
  const baris = await (await ambilDb()).select().from(audit).orderBy(desc(audit.id)).limit(300);
  return (
    <>
      <Kepala judul="Riwayat" sub="300 kejadian terakhir: masuk, gagal masuk, ekspor, dan perubahan data atau pengguna. Hanya Admin." />
      <div className="g">
        <Kartu judul="Kejadian">
          <div className="sc">
            <table>
              <thead>
                <tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Sasaran</th><th>Rincian</th></tr>
              </thead>
              <tbody>
                {baris.map((r) => (
                  <tr key={r.id}>
                    <td className="nu">{waktu.format(r.waktu)}</td>
                    <td>{r.pengguna ?? "-"}</td>
                    <td>{r.aksi}</td>
                    <td>{r.sasaran}</td>
                    <td>{r.rincian ? JSON.stringify(r.rincian) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Kartu>
      </div>
    </>
  );
}
