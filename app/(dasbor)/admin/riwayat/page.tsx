import { and, asc, desc, eq, gte, ilike, isNotNull, lt, type SQL } from "drizzle-orm";
import Link from "next/link";
import { Kartu } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { TombolYakin } from "@/components/tombol-yakin";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { akun, audit } from "@/lib/db/skema";
import { saringRiwayat, type SaringRiwayat } from "@/lib/saring-riwayat";
import { pulihkan } from "./aksi";
import { Kosong } from "@/components/kosong";

export const metadata = { title: "Riwayat | SocialLens" };

const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default async function Riwayat({ searchParams }: { searchParams: Promise<SaringRiwayat> }) {
  await wajibPeran("admin");
  const s = await searchParams;
  const db = await ambilDb();
  const f = saringRiwayat(s);
  const syarat: (SQL | undefined)[] = [
    f.pengguna ? eq(audit.pengguna, f.pengguna) : undefined,
    f.aksi ? eq(audit.aksi, f.aksi) : undefined,
    f.q ? ilike(audit.sasaran, `%${f.q.replace(/[%_\\]/g, "\\$&")}%`) : undefined,
    f.dari ? gte(audit.waktu, f.dari) : undefined,
    f.sebelum ? lt(audit.waktu, f.sebelum) : undefined,
  ];
  const baris = await db.select().from(audit).where(and(...syarat)).orderBy(desc(audit.id)).limit(300);
  const orang = (await db.selectDistinct({ x: audit.pengguna }).from(audit).orderBy(asc(audit.pengguna))).flatMap((r) => r.x ?? []);
  const aksi = (await db.selectDistinct({ x: audit.aksi }).from(audit).orderBy(asc(audit.aksi))).map((r) => r.x);
  const terhapus = await db.select().from(akun).where(isNotNull(akun.dihapusPada)).orderBy(desc(akun.dihapusPada));
  return (
    <>
      <Kepala judul="Riwayat" sub="Masuk, gagal masuk, ekspor, dan perubahan data atau pengguna. Hanya Admin." />
      <div className="g">
        <Kartu judul="Kejadian" catatan="Paling banyak 300 kejadian terbaru yang cocok.">
          <form className="f" action="/admin/riwayat" key={JSON.stringify(s)}>
            <select name="pengguna" defaultValue={f.pengguna} aria-label="Pengguna"><option value="">Semua pengguna</option>{orang.map((x) => <option key={x}>{x}</option>)}</select>
            <select name="aksi" defaultValue={f.aksi} aria-label="Aksi"><option value="">Semua aksi</option>{aksi.map((x) => <option key={x}>{x}</option>)}</select>
            <input type="search" name="q" defaultValue={f.q} placeholder="Cari sasaran" aria-label="Cari sasaran" />
            <label>Dari <input type="date" name="dari" defaultValue={s.dari ?? ""} /></label>
            <label>Sampai <input type="date" name="sampai" defaultValue={s.sampai ?? ""} /></label>
            <button type="submit">Saring</button>
            <Link href="/admin/riwayat">Hapus saringan</Link>
          </form>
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
                    <td><code className="ka">{r.aksi}</code></td>
                    <td>{r.sasaran}</td>
                    <td>{r.rincian ? <Rincian v={r.rincian} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {baris.length ? null : <Kosong jenis="cari" judul="Tidak ada kejadian yang cocok" kecil />}
        </Kartu>
        <Kartu judul={`Akun terhapus (${terhapus.length})`} catatan="Dipulihkan beserta riwayat metriknya.">
          {terhapus.length ? (
            <div className="sc">
              <table>
                <thead><tr><th>Akun</th><th>Unit</th><th>Platform</th><th>Dihapus</th><th></th></tr></thead>
                <tbody>
                  {terhapus.map((r) => (
                    <tr key={r.id}>
                      <th>{r.nama || r.email}</th><td>{r.unit}</td><td>{r.platform}</td><td className="nu">{waktu.format(r.dihapusPada!)}</td>
                      <td className="ak"><TombolYakin aksi={pulihkan} id={r.id} label="Pulihkan" tanya={`Pulihkan akun ${r.nama || r.email} (${r.unit})?`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Kosong judul="Tidak ada akun terhapus" kecil />
          )}
        </Kartu>
      </div>
    </>
  );
}

/** Rincian kejadian sebagai pasangan nama dan nilai, tanpa nilai kosong. */
function Rincian({ v }: { v: unknown }) {
  if (typeof v !== "object" || v === null) return <>{String(v)}</>;
  const isi = Object.entries(v).filter(([, x]) => x !== null && x !== "" && x !== undefined);
  return (
    <span className="rc">
      {isi.map(([k, x]) => (
        <span key={k}>
          <small>{k}</small>
          {typeof x === "object" ? JSON.stringify(x) : String(x)}
        </span>
      ))}
    </span>
  );
}
