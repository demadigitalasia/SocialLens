import { and, asc, eq, ilike, isNull, or } from "drizzle-orm";
import Link from "next/link";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { TombolYakin } from "@/components/tombol-yakin";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun } from "@/lib/db/skema";
import { PLATFORM, UNIT } from "@/lib/hitung/konstanta";
import { hapusAkun } from "./aksi";
import { FormAkun } from "./form-akun";

export const metadata = { title: "Input data | SocialLens" };

export default async function Input({ searchParams }: { searchParams: Promise<{ q?: string; ubah?: string }> }) {
  await wajibPeran("admin", "editor");
  const { q = "", ubah } = await searchParams;
  const db = await ambilDb();
  const cari = q.trim().replace(/[%_\\]/g, "\\$&");
  const daftar = await db
    .select()
    .from(akun)
    .where(and(isNull(akun.dihapusPada), cari ? or(ilike(akun.nama, `%${cari}%`), ilike(akun.email, `%${cari}%`)) : undefined))
    .orderBy(asc(akun.id))
    .limit(50);
  const sunting = ubah ? (await db.select().from(akun).where(and(eq(akun.id, Number(ubah) || 0), isNull(akun.dihapusPada))))[0] : undefined;
  const dasar = [...new Set((await db.select({ d: akun.dasarKlasifikasi }).from(akun)).map((r) => r.d).filter(Boolean))].sort();
  return (
    <>
      <Kepala judul="Input data" sub="Tambah atau ubah akun lewat form. Akun buatan form tidak pernah ditimpa oleh refresh Google Sheets." />
      <div className="g">
        <Kartu judul={sunting ? `Ubah akun ${sunting.nama}` : "Tambah akun"} catatan={sunting ? <Link href="/admin/input">Batal, kembali ke tambah akun</Link> : "Akun yang sama (unit, platform, nama) ditolak."}>
          <FormAkun unit={UNIT} platform={PLATFORM} dasar={dasar} nilai={sunting ? { ...sunting, perluKonfirmasi: sunting.perluKonfirmasi } : undefined} />
        </Kartu>
        <Kartu judul="Cari akun">
          <form className="f" action="/admin/input">
            <input type="search" name="q" defaultValue={q} placeholder="Nama akun atau email" aria-label="Cari akun" />
            <button type="submit">Cari</button>
          </form>
          <div className="sc">
            <table>
              <thead><tr><th>Akun</th><th>Unit</th><th>Platform</th><th>Klaster</th><th>Sumber</th><th>Aksi</th></tr></thead>
              <tbody>
                {daftar.map((r) => (
                  <tr key={r.id}>
                    <th>{r.nama || r.email}</th><td>{r.unit}</td><td>{r.platform}</td><td>{r.klaster === "official" ? "Official" : "Persona"}</td><td>{r.sumber === "manual" ? "Form" : r.sumber === "pencarian" ? "Pencarian" : "Google Sheets"}</td>
                    <td className="ak"><Link href={`/admin/input?ubah=${r.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>Ubah</Link>
                      {r.klaster === "official" ? <Link href={`/admin/input/metrik/${r.id}`}>Metrik</Link> : null}
                      <TombolYakin aksi={hapusAkun} id={r.id} label="Hapus" tanya={`Hapus akun ${r.nama || r.email} (${r.unit}, ${r.platform})? Admin bisa memulihkannya di Riwayat.`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mk">Menampilkan paling banyak 50 akun. Gunakan pencarian untuk mempersempit.</p>
        </Kartu>
      </div>
    </>
  );
}
