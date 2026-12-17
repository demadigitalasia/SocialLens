import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun, metrik } from "@/lib/db/skema";
import { hariIni, KONDISI } from "@/lib/metrik";
import { FormMetrik } from "./form-metrik";

export const metadata = { title: "Metrik akun | SocialLens" };

export default async function Metrik({ params }: { params: Promise<{ id: string }> }) {
  await wajibPeran("admin", "editor");
  const id = Number((await params).id) || 0;
  const db = await ambilDb();
  const [a] = await db.select().from(akun).where(and(eq(akun.id, id), isNull(akun.dihapusPada)));
  if (!a) notFound();
  const riwayat = await db.select().from(metrik).where(eq(metrik.akunId, id)).orderBy(desc(metrik.tanggal));
  return (
    <>
      <Kepala judul={`Metrik ${a.nama || a.email}`} sub={`${a.platform}, ${a.unit}. Dasbor memakai pemeriksaan dengan tanggal terbaru.`} />
      <div className="g">
        <Kartu judul="Isi hasil pemeriksaan" catatan={<Link href="/admin/input">Kembali ke Input data</Link>}>
          <p className="mk">Isi semua angka yang terlihat saat pemeriksaan. Yang dikosongkan dianggap tidak terbaca. Tanggal yang sudah ada akan diganti.</p>
          <FormMetrik id={a.id} hari={hariIni()} kondisi={KONDISI} />
        </Kartu>
        <Kartu judul="Riwayat pemeriksaan">
          {riwayat.length ? (
            <div className="sc">
              <table>
                <thead><tr><th>Tanggal cek</th><th className="nu">Pengikut</th><th className="nu">Posting</th><th>Posting terakhir</th><th className="nu">30 hari</th><th className="nu">Interaksi</th><th>Kondisi</th><th>Sumber</th></tr></thead>
                <tbody>
                  {riwayat.map((m) => (
                    <tr key={m.id}>
                      <th>{m.tanggal}</th><td className="nu">{m.pengikut ?? "-"}</td><td className="nu">{m.posting ?? "-"}</td><td>{m.postingTerakhir ?? "-"}</td>
                      <td className="nu">{m.posting30Hari ?? "-"}</td><td className="nu">{m.interaksiPerPosting ?? "-"}</td><td>{m.kondisi || "Normal"}</td>
                      <td>{m.sumber}{m.diisiOleh ? `, ${m.diisiOleh}` : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mk">Belum pernah diperiksa.</p>
          )}
        </Kartu>
      </div>
    </>
  );
}
